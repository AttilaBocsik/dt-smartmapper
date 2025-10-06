import { Injectable } from '@angular/core';
import { LayerList } from '../../classes/layer-list.class';
import { Project } from '../../classes/project.class';
import { AttributeInput } from '../../classes/attribute-input.class';
import { MapWrapperService } from './map-wrapper.service';
import { FeatureLocalService } from '../feature/feature-local.service';
import { ProjectionService } from '../projection.service';
import * as ol from 'openlayers'
import * as uuid from 'uuid/v1'
import { AsyncResponse }   from '../../models/async-response.model'
import { modificationStyle } from './assets/styles'

@Injectable()
export class FeatureModifyService {

  public featureToModify : ol.Feature = new ol.Feature()
  public isModificationInProgress :boolean  = false

  public rawModifyPoints : Array<[number,number]> = []
  public pointOlFeatures : Array<ol.Feature> = []

  public isClickListenerAdded: boolean = false

  public isModifyPointSelected : boolean = false
  public modifyPoint : ol.Feature = new ol.Feature()

  public isModifyPointDragOn : boolean = false

  private savedFeature : ol.Feature = new ol.Feature()

  public isMapInputInProgress: boolean = false

  public mapInputPoint : ol.Feature = new ol.Feature()

  constructor(private layerList:LayerList,
    private featureLocalService:FeatureLocalService,
    private project:Project,
    private attributeInput:AttributeInput,
    private projectionService:ProjectionService,
    private mapWrapperService:MapWrapperService)
  {

  }

  public async init()
  {
    this.featureToModify = new ol.Feature()
    this.isModificationInProgress = false

    this.rawModifyPoints  = []
    this.pointOlFeatures  = []

    this.isClickListenerAdded = false

    this.isModifyPointSelected  = false
    this.modifyPoint  = new ol.Feature()

    this.isModifyPointDragOn = false

    this.savedFeature = new ol.Feature()
    this.isMapInputInProgress = false
    this.mapInputPoint = new ol.Feature()
  }

  startModification(featureToModify:ol.Feature)
  {
    this.rawModifyPoints = []
    this.pointOlFeatures = []
    this.isModifyPointSelected = false
    this.isModifyPointDragOn = false
    this.featureToModify = featureToModify

    this.drawModifyPoints(featureToModify)

    this.mapWrapperService.hideAllVectorLayers()
    this.mapWrapperService.addFeatureToOlLayer('modificationFeatureLayer', featureToModify)
    this.mapWrapperService.showLayer('modificationLayer')
    this.mapWrapperService.showLayer('modificationFeatureLayer')
    this.mapWrapperService.showLayer('positionLayer')
    this.isModificationInProgress = true

    this.handleAttributes(featureToModify)
    featureToModify = this.mapWrapperService.featureToGeoJson(featureToModify)

    if(!this.isClickListenerAdded)  this.addSingleClickListener()
  }

  private drawModifyPoints(featureToModify:ol.Feature)
  {
    this.rawModifyPoints = []
    this.pointOlFeatures = []
    featureToModify = this.mapWrapperService.featureToGeoJson(featureToModify)

    if(featureToModify.geometry.type.toLowerCase() == 'point') {
      this.rawModifyPoints = [featureToModify.geometry.coordinates]

      this.pointOlFeatures.push(new ol.Feature({
        geometry: new ol.geom.Point(ol.proj.transform(featureToModify.geometry.coordinates, 'EPSG:4326', 'EPSG:3857')),
        clientId: uuid(),
        layerClientId: 'modificationLayer'
      }))
      this.mapWrapperService.addFeatureToOlLayer('modificationLayer', this.pointOlFeatures[0])
    } else if(featureToModify.geometry.type.toLowerCase() == 'linestring'){
      for(let i = 0; i < featureToModify.geometry.coordinates.length; i++)
      {
        this.rawModifyPoints.push(featureToModify.geometry.coordinates[i])
        this.pointOlFeatures.push(new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.transform(featureToModify.geometry.coordinates[i], 'EPSG:4326', 'EPSG:3857')),
          clientId: uuid(),
          layerClientId: 'modificationLayer'
        }))
        this.mapWrapperService.addFeatureToOlLayer('modificationLayer', this.pointOlFeatures[this.pointOlFeatures.length-1])
      }
    } else if(featureToModify.geometry.type.toLowerCase() == 'polygon'){
      for(let i = 0; i < featureToModify.geometry.coordinates[0].length-1; i++) //Length-1, because polygon has the first coordinate pair twice in the list.
      {
        this.rawModifyPoints.push(featureToModify.geometry.coordinates[0][i])
        this.pointOlFeatures.push(new ol.Feature({
          geometry: new ol.geom.Point(ol.proj.transform(featureToModify.geometry.coordinates[0][i], 'EPSG:4326', 'EPSG:3857')),
          clientId: uuid(),
          layerClientId: 'modificationLayer'
        }))
        this.mapWrapperService.addFeatureToOlLayer('modificationLayer', this.pointOlFeatures[this.pointOlFeatures.length-1])
      }
      console.log('poly modif points: ', this.rawModifyPoints)
    }
  }

  /**
  *   térképes pont hozzáadás engedélyezése
  */
  public enableMapInput()
  {
    this.isMapInputInProgress = true
  }

  /**
  *   térképes pont hozzáadás engedélyezése
  */
  public cancelMapInput()
  {
    this.isMapInputInProgress = false
  }

  /**
  * térképes pont hozzáadás befejezése
  */
  public finishMapInput()
  {
    this.isMapInputInProgress = false
  }
  /**
  * Pont törlése a kijelölt ft-ből
  */
  public deleteSelectedPointFromFeature()
  {
    this.deletePointFromFeature(this.modifyPoint)
    this.modifyPoint = new ol.Feature()
    this.isModifyPointSelected = false
  }

  /**
  * Pont törlése a kijelölt ft-ből
  */
  public deletePointFromFeature(featureToDelete: ol.Feature)
  {
    this.rawModifyPoints = []
    for(let i = 0; i < this.pointOlFeatures.length; i++)
    {
      if(this.pointOlFeatures[i].getGeometry().getType().toLowerCase() == 'point' && this.pointOlFeatures[i].getProperties().clientId != featureToDelete.getProperties().clientId)
      {
        let wgsPos = this.projectionService.webMercatorToWgs(this.pointOlFeatures[i].getGeometry().getCoordinates())
        this.rawModifyPoints.push(wgsPos)
      }
    }
    this.pointOlFeatures =  this.pointOlFeatures.filter((olFt:ol.Feature) => olFt.getProperties().clientId != featureToDelete.getProperties().clientId)

    this.redrawModifyFeature()
    this.mapWrapperService.removeFeatureFromOlLayer('modificationLayer', featureToDelete)

    if(this.pointOlFeatures.length == 0 ) this.mapWrapperService.cleanOlLayer('modificationLayer')
  }

  private redrawModifyFeature()
  {
    this.mapWrapperService.removeFeatureFromOlLayer('modificationFeatureLayer', this.featureToModify)
    if(this.pointOlFeatures.length > 0)
    {
      if(this.featureToModify.getGeometry().getType().toLowerCase() == 'polygon'){
        let oldGeoJsonFeature = this.mapWrapperService.featureToGeoJson(this.featureToModify)
        this.rawModifyPoints.push(this.rawModifyPoints[0])
        let newGeoJsonPolygon = {
          type:'Feature',
          geometry: {
            type:'Polygon',
            coordinates:[this.rawModifyPoints],
          },
          properties: oldGeoJsonFeature.properties
        }
        this.featureToModify = this.mapWrapperService.geoJsonToFeature(newGeoJsonPolygon)[0]
      }

      if(this.featureToModify.getGeometry().getType().toLowerCase() == 'linestring'){
        let oldGeoJsonFeature = this.mapWrapperService.featureToGeoJson(this.featureToModify)
        let newGeoJsonFeature = {
          type:'Feature',
          geometry: {
            type:'LineString',
            coordinates:this.rawModifyPoints,
          },
          properties: oldGeoJsonFeature.properties
        }
        this.featureToModify = this.mapWrapperService.geoJsonToFeature(newGeoJsonFeature)[0]
      }

      if(this.featureToModify.getGeometry().getType().toLowerCase() == 'point'){
        let oldGeoJsonFeature = this.mapWrapperService.featureToGeoJson(this.featureToModify)
        let newGeoJsonFeature = {
          type:'Feature',
          geometry: {
            type:'Point',
            coordinates:this.rawModifyPoints[0],
          },
          properties: oldGeoJsonFeature.properties
        }
        this.featureToModify = this.mapWrapperService.geoJsonToFeature(newGeoJsonFeature)[0]
      }

      this.mapWrapperService.addFeatureToOlLayer('modificationFeatureLayer', this.featureToModify)
    }


    //refresh attrs page-attribute-input
    this.handleAttributes(this.featureToModify)
  }

  /**
  * Feliratkozás a térképen történő kattintásokra
  */
  private addSingleClickListener()
  {
    this.mapWrapperService.map.on("click", (evt:any) => {
      if(this.isMapInputInProgress)
      {
        let coords = this.mapWrapperService.map.getCoordinateFromPixel(evt.pixel)

        if(this.featureToModify.getGeometry().getType().toLowerCase() == 'point' && this.rawModifyPoints.length > 0)
        {

        } else {
          this.addPointToModification(this.projectionService.webMercatorToWgs(coords))
          this.isMapInputInProgress = false
          this.redrawModifyFeature()
          console.log('draw modif w points: ', this.rawModifyPoints)
          console.log(this.mapWrapperService.featureToGeoJson(this.featureToModify))
        }
      } else {
        if(this.isModifyPointDragOn) {
          this.handleModifyPointMove(evt)
        } else {
          let closestFeature = this.mapWrapperService.findOlLayer('modificationLayer').getSource().getClosestFeatureToCoordinate(this.mapWrapperService.map.getCoordinateFromPixel(evt.pixel))
          if(closestFeature != null && closestFeature.getGeometry().getType().toLowerCase() == 'point') this.handleFeatureSelection(closestFeature)
        }
      }

    })
    this.isClickListenerAdded = true
    return true
  }

  private handleModifyPointMove(evt:any)
  {
    this.modifyPoint.getGeometry().setCoordinates(this.mapWrapperService.map.getCoordinateFromPixel(evt.pixel))

    this.rawModifyPoints = []
    for(let i = 0; i < this.pointOlFeatures.length; i++)
    {
      if(this.pointOlFeatures[i].getGeometry().getType().toLowerCase() == 'point')
      {
        let wgsPos = this.projectionService.webMercatorToWgs(this.pointOlFeatures[i].getGeometry().getCoordinates())
        this.rawModifyPoints.push(wgsPos)
      }
    }

    this.redrawModifyFeature()
  }

  addPointToModification(pointToAdd: [number,number]) : boolean
  {
    if(this.featureToModify.getGeometry().getType().toLowerCase() == 'point' && this.rawModifyPoints.length > 0) return false

    let newPointFt = new ol.Feature({
      geometry: new ol.geom.Point(ol.proj.transform(pointToAdd, 'EPSG:4326', 'EPSG:3857')),
      clientId: uuid(),
      layerClientId: 'modificationLayer'
    })

    this.pointOlFeatures.push(newPointFt)

    this.rawModifyPoints = []
    for(let i = 0; i < this.pointOlFeatures.length; i++) this.rawModifyPoints.push(this.projectionService.webMercatorToWgs(this.pointOlFeatures[i].getGeometry().getCoordinates()))

    this.mapWrapperService.addFeatureToOlLayer('modificationLayer', newPointFt)

    console.log('draw with point:', this.rawModifyPoints)

    this.redrawModifyFeature()
    return true
  }

  private handleFeatureSelection(feature:any)
  {
    if(this.isModifyPointDragOn) return true

    if(this.modifyPoint.getProperties().clientId == feature.getProperties().clientId && typeof feature.getProperties().clientId == 'string' && typeof this.modifyPoint.getProperties().clientId == 'string')
    {
      for(let i = 0; i < this.pointOlFeatures.length; i++) {
        this.pointOlFeatures[i].setStyle(modificationStyle.Point)
        this.isModifyPointSelected = false
        this.modifyPoint = new ol.Feature()
      }
    } else {
      for(let i = 0; i < this.pointOlFeatures.length; i++) {

        if(this.pointOlFeatures[i].getGeometry().getType().toLowerCase() == 'point' && this.pointOlFeatures[i].getProperties().layerClientId == 'modificationLayer') {

          if(this.pointOlFeatures[i].getProperties().clientId != feature.getProperties().clientId) this.pointOlFeatures[i].setStyle(modificationStyle.Point)

          if(this.pointOlFeatures[i].getProperties().clientId == feature.getProperties().clientId) {
            this.pointOlFeatures[i].setStyle(new ol.style.Style({
              image: new ol.style.Circle({
                radius: 15,
                fill: null,
                stroke: new ol.style.Stroke({ color: 'orange', width: 3})
              })
            }))
          }

          if( typeof feature.getProperties().clientId == 'string'){
            this.modifyPoint = feature
            this.isModifyPointSelected = true
          }
        }
      }
    }
    if( typeof this.modifyPoint.getProperties().clientId != 'string') this.isModifyPointSelected = false
  }

  public enableModifyPointMove()
  {
    this.savedFeature = this.featureToModify
    this.isModifyPointDragOn = true
  }


  public acceptModifyPointMove()
  {
    this.isModifyPointDragOn = false
    this.mapWrapperService.cleanOlLayer('modificationLayer')
    this.mapWrapperService.cleanOlLayer('modificationFeatureLayer')
    this.drawModifyPoints(this.featureToModify)
    this.mapWrapperService.addFeatureToOlLayer('modificationFeatureLayer', this.featureToModify)
    this.isModifyPointSelected = false
  }

  public cancelModifyPointMove()
  {
    this.rawModifyPoints = []
    this.pointOlFeatures = []
    this.isModifyPointSelected = false
    this.isModifyPointDragOn = false
    this.featureToModify = this.savedFeature
    this.mapWrapperService.cleanOlLayer('modificationLayer')
    this.mapWrapperService.cleanOlLayer('modificationFeatureLayer')
    this.drawModifyPoints(this.featureToModify)
    this.mapWrapperService.addFeatureToOlLayer('modificationFeatureLayer', this.featureToModify)
  }

  async finishModification(): Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function) => {
      try{
        let modifiedFeature = this.mapWrapperService.featureToGeoJson(this.featureToModify)
        if(modifiedFeature.geometry.type.toLowerCase() == 'point')
        {
          if(modifiedFeature.geometry.coordinates.length != 2) return resolve({success:false, message:'geometryError', data:{}})
        } else if(modifiedFeature.geometry.type.toLowerCase() == 'linestring') {
          if(modifiedFeature.geometry.coordinates.length < 2) return resolve({success:false, message:'geometryError', data:{}})
        } else if(modifiedFeature.geometry.type.toLowerCase() == 'polygon') {
          if(modifiedFeature.geometry.coordinates[0].length < 4) return resolve({success:false, message:'geometryError', data:{}})
        }

        modifiedFeature.properties.attributes = this.attributeInput.getInputAttrs()

        await this.handleModification(modifiedFeature)

        this.mapWrapperService.cleanOlLayer('modificationLayer')
        this.mapWrapperService.cleanOlLayer('modificationFeatureLayer')

        this.mapWrapperService.cleanOlLayer('selectLayer')
        this.mapWrapperService.hideLayer('modificationLayer')
        this.mapWrapperService.hideLayer('modificationFeatureLayer')
        this.featureToModify = new ol.Feature()
        this.mapWrapperService.showAllVectorLayers()
        this.isModificationInProgress = false
        this.isModifyPointSelected = false
        this.isModifyPointDragOn = false
        this.modifyPoint = new ol.Feature()
        return resolve({success:true, message:'', data:{}})
      } catch(ex) {
        console.error('featureModifyService finishModification error: ', ex)
        return resolve({success:true, message:'', data:{}})
      }
    })
  }

  async handleModification(modifiedFeature:any)
  {
    let dbModifyResult  = await this.featureLocalService.modify(modifiedFeature.properties.clientId, this.layerList.getActive().clientId, this.project.clientId, modifiedFeature)
    if(dbModifyResult.success) {
      this.layerList.getActive().removeFeatures([modifiedFeature.properties.clientId])
      this.mapWrapperService.removeFeatureFromOlLayer(this.layerList.getActive().clientId, this.featureToModify)
      this.layerList.getActive().addFeatures([ modifiedFeature ])
      this.mapWrapperService.addFeatureToOlLayer(this.layerList.getActive().clientId, this.mapWrapperService.geoJsonToFeature(modifiedFeature)[0])
    } else {
      console.error('Ft db modify error', dbModifyResult)
    }
  }

  cancelModification()
  {
    this.featureToModify = new ol.Feature()

    this.mapWrapperService.cleanOlLayer('modificationLayer')
    this.mapWrapperService.cleanOlLayer('modificationFeatureLayer')

    this.mapWrapperService.hideLayer('modificationFeatureLayer')
    this.mapWrapperService.hideLayer('modificationLayer')
    this.featureToModify = new ol.Feature()
    this.mapWrapperService.showAllVectorLayers()
    this.isModificationInProgress = false
    this.isModifyPointSelected = false
    this.modifyPoint = new ol.Feature()
    this.isModifyPointDragOn = false
  }

  handleAttributes(feature:any)
  {
    this.attributeInput.feature = this.mapWrapperService.featureToGeoJson(feature)
    let connectingLayer = this.layerList.getByClientId(feature.getProperties().layerClientId)
    this.attributeInput.processAttributeSchema(connectingLayer.attributeSchema, feature.getProperties().attributes, false)
  }
}
