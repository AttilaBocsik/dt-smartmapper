import { Injectable } from '@angular/core';
import { LayerList } from '../../classes/layer-list.class';
import { Project } from '../../classes/project.class';
import { Layer } from '../../classes/layer.class';
import { AttributeInput } from '../../classes/attribute-input.class';
import { MapWrapperService } from './map-wrapper.service';
import { FeatureLocalService } from '../feature/feature-local.service';
import { AsyncResponse }   from '../../models/async-response.model'
import { PositionService } from '../position.service'
import { OrientationService } from '../orientation.service'
import { ProjectionService } from '../projection.service'

import * as ol from 'openlayers'
import * as uuid from 'uuid/v1'
import * as turf from '@turf/turf'

@Injectable()
export class MapInputService {

  private inputInterval : any = null
  public isAutoInputInProgress: boolean = false
  public inputInfo : any = {
    featureType: 'point',
    lastSectionLength:0,
    length: 0,
    area : 0,
    lastPoint: '---'
  }

  public clickCb = (evt:any) => {
    console.log('input:', evt.coordinate)
    var coordinates = ol.proj.transform(evt.coordinate, 'EPSG:3857', 'EPSG:4326')
    if(this.layerList.getActive().isInputInProgress) {
      this.addPointToInput(coordinates)
    }
  }

  private isListenerAdded : boolean = false
  constructor(private layerList:LayerList,
    private featureLocalService:FeatureLocalService,
    private project:Project,
    private attributeInput:AttributeInput,
    private positionService:PositionService,
    private orientationService:OrientationService,
    private projectionService:ProjectionService,
    private mapWrapperService:MapWrapperService)
  {

  }

  async init( ) :Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        if(!this.addSingleClickListener()) throw new Error ('addFeatureSingleClickListener was not true!')
        return resolve(true)
      } catch(ex) {
        console.error('MapInputService init error: ', ex)
        return resolve(false)
      }
    })
  }

  /**
  * Feliratkozás a térképen történő kattintásokra
  */
  private addSingleClickListener()
  {

      this.mapWrapperService.map.un('click', this.clickCb)
      this.mapWrapperService.map.on('click', this.clickCb)
    return true
  }


  /**
  * Start input, mérőpanel bevitelhez
  */
  public startAutoInput(minDistance: number, degree: number, shift:number, time:number) : AsyncResponse
  {
    this.inputInfo = {
      featureType: 'point',
      lastSectionLength:0,
      length: 0,
      area : 0,
      lastPoint: '---'
    }

    if(this.inputInterval != null) clearInterval(this.inputInterval)

    let actualPosition = this.positionService.getPosition()
    if( actualPosition[0] != -1000 && actualPosition[1] != -1000 )
    {
      this.orientationService.startCompass()
      this.inputInterval = setInterval(() => {
        actualPosition = <[number, number]> this.positionService.getPosition()
        this.checkAutoInputPoint(  <[number, number]>actualPosition , /*this.orientationService.getOrientation()+*/degree, shift/1000, minDistance )
      }, time)
      this.isAutoInputInProgress = true
      this.renderInputs()

      return {success:true, data:{}, message:''}
    } else {
      return {success:false, data:{}, message:'noPosition'}
    }
  }

  private checkAutoInputPoint(point:[number, number], bearing:number, distance:number, minDistance:number)
  {
    if(point[0] != -1000 && point[1] != -1000)
    {
      if( this.layerList.getActive().inputPoints.length > 0 ){
        let pointToAdd = turf.destination(point, distance, bearing, {units: 'kilometers'})

        let dist = (turf.length(turf.lineString([pointToAdd.geometry.coordinates, this.layerList.getActive().inputPoints[ this.layerList.getActive().inputPoints.length-1 ].geometry.coordinates]), {units: 'kilometers'}))*1000
        //this.singleMeasurements.length =  Math.round(turfCalcRes * 1000) / 1000
        if(dist >= minDistance)  this.addPointToInput(<[number,number]> pointToAdd.geometry.coordinates)
      } else {
        let pointToAdd = turf.destination(point, distance, bearing, {units: 'kilometers'})
        this.addPointToInput(<[number,number]> pointToAdd.geometry.coordinates)
      }
    }
  }

  public pauseAutoInput()
  {
    if(this.inputInterval != null) clearInterval(this.inputInterval)
  }

  /**
  * Pont hozzáadása a bevitelhez
  */
  public addPointToInput(coords: [number, number])
  {
    let inputPoint = { type:'Feature', properties:{ clientId: uuid(), layerClientId: this.layerList.getActive().clientId }, geometry: { type: 'Point', coordinates: coords} }
    if( (this.layerList.getActive().featureType.toLowerCase() == 'point' &&   this.layerList.getActive().inputPoints.length == 0) || this.layerList.getActive().featureType.toLowerCase() != 'point' ) {
      this.layerList.getActive().inputPoints.push(inputPoint)
      console.log('inputpoints after add:', this.layerList.getActive().inputPoints)
      this.calcInputInfo(this.layerList.getActive())
    }
    this.renderInputs()
  }

  /**
  * input infó előállítása
  */
  private calcInputInfo(layer:Layer)
  {
    this.inputInfo.featureType = layer.featureType.toLowerCase()
    if(layer.inputPoints.length == 0)  {
      this.inputInfo = {
        featureType: this.inputInfo.featureType,
        lastSectionLength:0,
        length: 0,
        area : 0,
        lastPoint: '---'
      }
    }
    if(layer.featureType.toLowerCase() == 'point')
    {
      if(layer.inputPoints.length > 0 ) this.inputInfo.lastPoint = layer.inputPoints[ layer.inputPoints.length-1 ].geometry.coordinates
    } else if(layer.featureType.toLowerCase() == 'linestring') {
      if(layer.inputPoints.length > 0 ) this.inputInfo.lastPoint = layer.inputPoints[ layer.inputPoints.length-1 ].geometry.coordinates
      if(layer.inputPoints.length > 1 ) {
        //Calc last section len
        let turfCalcRes = (turf.length(turf.lineString([  layer.inputPoints[ layer.inputPoints.length-1 ].geometry.coordinates,  layer.inputPoints[ layer.inputPoints.length-2 ].geometry.coordinates]), {units: 'kilometers'}))*1000
        this.inputInfo.lastSectionLength =  Math.round(turfCalcRes * 1000) / 1000

        let inputCoords : Array<[number, number]> = []
        for(let i = 0; i < layer.inputPoints.length; i++) inputCoords.push(layer.inputPoints[ i ].geometry.coordinates)
        //Calc the whole len
        turfCalcRes = (turf.length(turf.lineString(inputCoords), {units: 'kilometers'}))*1000
        this.inputInfo.length =  Math.round(turfCalcRes * 1000) / 1000
      }
      if(layer.inputPoints.length == 1 )
      {
        this.inputInfo.lastSectionLength = 0
        this.inputInfo.length = 0
        this.inputInfo.area = 0
      }
    } else if(layer.featureType.toLowerCase() == 'polygon') {
      if(layer.inputPoints.length > 0 ) this.inputInfo.lastPoint = layer.inputPoints[ layer.inputPoints.length-1 ].geometry.coordinates
      if(layer.inputPoints.length > 1 ) {
        //Calc last section len
        let turfCalcRes = (turf.length(turf.lineString([  layer.inputPoints[ layer.inputPoints.length-1 ].geometry.coordinates,  layer.inputPoints[ layer.inputPoints.length-2 ].geometry.coordinates]), {units: 'kilometers'}))*1000
        this.inputInfo.lastSectionLength =  Math.round(turfCalcRes * 1000) / 1000

        let inputCoords : Array<[number, number]> = []
        for(let i = 0; i < layer.inputPoints.length; i++) inputCoords.push(layer.inputPoints[ i ].geometry.coordinates)
        //Calc the whole len
        turfCalcRes = (turf.length(turf.lineString(inputCoords), {units: 'kilometers'}))*1000
        this.inputInfo.length =  Math.round(turfCalcRes * 1000) / 1000

        if(inputCoords.length > 2)
        {
          //calc the area
          inputCoords.push(inputCoords[0])
          let turfAreaRes = turf.area(turf.polygon([inputCoords]))
          this.inputInfo.area = Math.round(turfAreaRes * 1000) / 1000
        }
        if(layer.inputPoints.length == 1 )
        {
          this.inputInfo.lastSectionLength = 0
          this.inputInfo.length = 0
        }

        if(layer.inputPoints.length  < 3) { this.inputInfo.area = 0   }
      }
    }

    if(this.inputInfo.lastPoint != '---')
    {
      if(layer.srs == 'EPSG:3857') this.inputInfo.lastPoint = this.projectionService.wgsToWebMercator(this.inputInfo.lastPoint)
      if(layer.srs == 'EPSG:23700') this.inputInfo.lastPoint = this.projectionService.wgsToEOV(this.inputInfo.lastPoint)
    }
  }

  /**
  * Utolsó pont eltávoltítása a bevitelből
  */
  public removeLastPointFromInput()
  {
    if(this.layerList.getActive().inputPoints.length > 0) this.layerList.getActive().inputPoints.splice(-1,1)
    this.renderInputs()
    this.calcInputInfo(this.layerList.getActive())
  }

  /**
  * Input törlése
  */
  public cancelInput()
  {
    this.layerList.getActive().inputPoints = []
    this.layerList.getActive().isInputInProgress = false
    if(this.inputInterval != null) clearInterval(this.inputInterval)
    this.renderInputs()
  }

  /*
  * Akív réteg bevitelének kirajzolása
  */
  private renderInputs()
  {
    this.mapWrapperService.cleanOlLayer("drawlayer")
    for(let i = 0; i < this.layerList.layerList.length; i++)
    {
      let inputPointList = this.layerList.layerList[i].inputPoints
      if(inputPointList.length > 0)
      {
        if(this.layerList.layerList[i].featureType.toLowerCase() == 'point') this.renderInputPoint(inputPointList[0])
        if(this.layerList.layerList[i].featureType.toLowerCase() == 'polygon') this.renderInputPolygon(inputPointList)
        if(this.layerList.layerList[i].featureType.toLowerCase() == 'linestring') this.renderInputLineString(inputPointList)
      }
    }
  }

  /**
  * Input befejezése, draw layer takarítés, ft. hozzáadása a valós réteghez + adatbázis mentés
  */
  async finishInput()
  {
    return new Promise<AsyncResponse>( async (resolve:Function) => {
      try {
        let saveRes : AsyncResponse = {success: false, data:{}, message:'applicationError'}
        if((this.layerList.getActive().isInputInProgress || this.isAutoInputInProgress) && this.layerList.getActive().inputPoints.length > 0)
        {
          let inputPointList = this.layerList.getActive().inputPoints
          if(this.layerList.getActive().featureType.toLowerCase() == 'point') saveRes = await this.saveNewPointFeature(inputPointList[0])
          if(this.layerList.getActive().featureType.toLowerCase() == 'polygon' && this.layerList.getActive().inputPoints.length > 2) saveRes = await this.saveNewPolygonFeature(inputPointList)
          if(this.layerList.getActive().featureType.toLowerCase() == 'linestring' && this.layerList.getActive().inputPoints.length > 1) saveRes = await this.saveNewLineStringFeature(inputPointList)
        }
        this.layerList.getActive().isInputInProgress = false
        return resolve(saveRes)
      } catch(ex) {
        //TODO: Log service integration
        console.error('mapWrapper/finishInput error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  //==== Rajzolás featureType szerint=====
  /**
  * Ha az aktív réteg polygonos, akkor ez rajzolja ki az inputot
  */
  private renderInputPolygon(inputPointList:Array<any>)
  {
    let polygonPointList = []

    for(let i = 0; i < inputPointList.length; i++)
    {
      polygonPointList.push(inputPointList[i].geometry.coordinates)
      let olFt = new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.transform(inputPointList[i].geometry.coordinates, 'EPSG:4326', 'EPSG:3857')),
          name: ''
      })
      this.mapWrapperService.addFeatureToOlLayer('drawlayer', olFt)
    }

    if(polygonPointList.length > 1)
    {
      let polygon = new ol.geom.Polygon([polygonPointList])
      polygon.transform('EPSG:4326', 'EPSG:3857')
      this.mapWrapperService.addFeatureToOlLayer('drawlayer', new ol.Feature(polygon))
    }
  }

  /**
  * Ha az aktív réteg linestring, akkor ez rajzolja ki az inputot
  */
  private renderInputLineString(inputPointList:Array<any>)
  {
    let linePointList = []
    for(let i = 0; i < inputPointList.length; i++)
    {
      linePointList.push(inputPointList[i].geometry.coordinates)
      let olFt = new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.transform(inputPointList[i].geometry.coordinates, 'EPSG:4326', 'EPSG:3857')),
          name: ''
      })
      this.mapWrapperService.addFeatureToOlLayer('drawlayer', olFt)
    }

    if(linePointList.length > 1)
    {
      let lineString = new ol.geom.LineString(linePointList)
      lineString.transform('EPSG:4326', 'EPSG:3857')
      this.mapWrapperService.addFeatureToOlLayer('drawlayer', new ol.Feature(lineString))
    }
  }

  /**
  * Ha az aktív réteg point, akkor ez rajzolja ki az inputot
  */
  private renderInputPoint(inputPoint: any)
  {
    let olFt = new ol.Feature({
      geometry: new ol.geom.Point(ol.proj.transform(inputPoint.geometry.coordinates, 'EPSG:4326', 'EPSG:3857')),
      name: ''
    })
    this.mapWrapperService.addFeatureToOlLayer('drawlayer', olFt)
  }


  //===Kirajzolt feature-ök mentése típus szerint===
  /**
  * Point feature mentése inputból
  */
  private async saveNewPointFeature(inputPoint: any)
  {
    return new Promise<AsyncResponse>( async (resolve:Function) => {
      try {
        inputPoint.properties =  {
          attributeId:'',
          attributes:this.attributeInput.getInputAttrs(),
          layerClientId: this.layerList.getActive().clientId,
          clientId: '',
          geometryId: ''
        }
        console.log('Point to save: ', inputPoint)
        let saveRes  = await this.featureLocalService.saveUnexisting(this.project.clientId, this.layerList.getActive().clientId, inputPoint)
        if(!saveRes.success)  throw new Error('Cannot save feature to local db')

        saveRes.data.feature.geoJsonFeature.properties.clientId = saveRes.data.feature.clientId

        this.layerList.getActive().inputPoints = []
        this.layerList.getActive().isInputInProgress = false
        this.renderInputs()

        let olFt = new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.transform(inputPoint.geometry.coordinates, 'EPSG:4326', 'EPSG:3857')),
          name: ''
        })

        olFt.set("attributeId", '')
        olFt.set("attributes", this.attributeInput.getInputAttrs())
        olFt.set("layerClientId", this.layerList.getActive().clientId)
        olFt.set("clientId", saveRes.data.feature.clientId)
        olFt.set("geometryId", '')

        this.mapWrapperService.addFeatureToOlLayer(this.layerList.getActive().clientId, olFt)
        this.layerList.getActive().featureList.push(saveRes.data.feature.geoJsonFeature)
        return resolve(saveRes)
      } catch(ex) {
        //TODO: Log service integration
        console.error('mapWrapper/finishInput error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Polygon feature mentése inputból
  */
  private saveNewPolygonFeature(inputPoints: any)
  {
    return new Promise<AsyncResponse>( async (resolve:Function) => {
      try {
        let coords = []
        console.log('inputpoints:', inputPoints)
        for(let i = 0; i < inputPoints.length; i++) coords.push(inputPoints[i].geometry.coordinates)

        if(coords.length > 2)
        {
          coords.push(coords[0])
          let inputFeature = {
            type: "Feature",
            properties: {
              attributeId:'',
              attributes:this.attributeInput.getInputAttrs(),
              layerClientId: this.layerList.getActive().clientId,
              clientId: '',
              geometryId: ''
            },
            geometry: {
              type: "Polygon",
              coordinates: [
                coords
              ]
            }
          }

          console.log('inputFeature:', inputFeature)
          let saveRes  = await this.featureLocalService.saveUnexisting(this.project.clientId, this.layerList.getActive().clientId, inputFeature)
          if(!saveRes.success)  throw new Error('Cannot save feature to local db')

          this.layerList.getActive().inputPoints = []
          this.layerList.getActive().isInputInProgress = false
          this.renderInputs()

          let polygon = new ol.geom.Polygon([coords])
          polygon.transform('EPSG:4326', 'EPSG:3857')

          let olFt = new ol.Feature(polygon)

          olFt.set("attributeId", '')
          olFt.set("attributes", this.attributeInput.getInputAttrs())
          olFt.set("layerClientId", this.layerList.getActive().clientId)
          olFt.set("clientId", saveRes.data.feature.clientId)
          olFt.set("geometryId", '')

          this.mapWrapperService.addFeatureToOlLayer(this.layerList.getActive().clientId, olFt)

          saveRes.data.feature.geoJsonFeature.properties.clientId = saveRes.data.feature.clientId
          this.layerList.getActive().featureList.push(saveRes.data.feature.geoJsonFeature)
          return resolve(saveRes)
        } else {
          return resolve({success: false, data: {}, message: 'coordLengthError'})
        }
      } catch(ex) {
        //TODO: Log service integration
        console.error('mapWrapper/finishInput error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Linestring feature mentése inputból
  */
  private saveNewLineStringFeature(inputPoints: any)
  {
    return new Promise<AsyncResponse>( async (resolve:Function) => {
      try {
        let coords = []

        for(let i = 0; i < inputPoints.length; i++) coords.push(inputPoints[i].geometry.coordinates)
        let inputFeature = {
          type: "Feature",
          properties: {
            attributeId:'',
            attributes:this.attributeInput.getInputAttrs(),
            layerClientId: this.layerList.getActive().clientId,
            clientId: '',
            geometryId: ''
          },
          geometry: {
            type: "LineString",
            coordinates: coords
          }
        }
        let saveRes  = await this.featureLocalService.saveUnexisting(this.project.clientId, this.layerList.getActive().clientId, inputFeature)
        if(!saveRes.success)  throw new Error('Cannot save feature to local db')

        this.layerList.getActive().inputPoints = []
        this.layerList.getActive().isInputInProgress = false
        this.renderInputs()

        let lineString = new ol.geom.LineString(coords)
        lineString.transform('EPSG:4326', 'EPSG:3857')

        let olFt = new ol.Feature(lineString)

        olFt.set("attributeId", '')
        olFt.set("attributes", this.attributeInput.getInputAttrs())
        olFt.set("layerClientId", this.layerList.getActive().clientId)
        olFt.set("clientId", saveRes.data.feature.clientId)
        olFt.set("geometryId", '')

        this.mapWrapperService.addFeatureToOlLayer(this.layerList.getActive().clientId, olFt)
        saveRes.data.feature.geoJsonFeature.properties.clientId = saveRes.data.feature.clientId

        this.layerList.getActive().featureList.push(saveRes.data.feature.geoJsonFeature)
        return resolve(saveRes)
      } catch(ex) {
        //TODO: Log service integration
        console.error('mapWrapper/finishInput error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
