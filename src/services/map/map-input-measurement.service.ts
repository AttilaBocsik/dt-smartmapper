import { Injectable } from '@angular/core';
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { ProjectionService } from '../projection.service'
import { LayerList } from '../../classes/layer-list.class'
import * as ol from 'openlayers'
import * as uuid from 'uuid/v1'
import * as turf from '@turf/turf'

@Injectable()
export class MapInputMeasurementService {

  public isMeasurementOn : boolean = false
  public measurementType: string = 'distance'

  public measurementPoints : Array<[number,number]> = []

  public isMapClickListenerAdded : boolean = false

  public length :number = 0
  public area :number = 0
  private measurementFt : ol.Feature = new ol.Feature()

  constructor(
    private layerList:LayerList,
    private projectionService:ProjectionService,
    private mapWrapperService:MapWrapperService)
  {

  }

  private addFeatureSingleClickListener()
  {
    let clickFunc = (evt:any) => {
      if(this.isMeasurementOn)
      {
        let coords = this.mapWrapperService.map.getCoordinateFromPixel(evt.pixel)
        coords = this.projectionService.webMercatorToWgs(coords)
        this.measurementPoints.push(coords)
        this.renderFeatures()
      }
    }

    if(!this.isMapClickListenerAdded) if(typeof this.mapWrapperService.map.on == 'function') this.mapWrapperService.map.on('click', clickFunc)

    this.isMapClickListenerAdded = true
    return true
  }

  public startDistanceMeasurement()
  {
    this.addFeatureSingleClickListener()
    this.isMeasurementOn = true
    this.measurementType = 'distance'
    this.measurementFt = new ol.Feature()
    this.measurementPoints = []
    this.length = 0
    this.area = 0
  }

  public startAreaMeasurement()
  {
    this.addFeatureSingleClickListener()
    this.isMeasurementOn = true
    this.measurementType = 'area'
    this.measurementFt = new ol.Feature()
    this.measurementPoints = []
    this.length = 0
    this.area = 0
  }

  public addPoint(coords:[number, number])
  {
    if(this.isMeasurementOn)
    {
      this.measurementPoints.push(coords)
      this.renderFeatures()
    }
  }

  renderFeatures()
  {
    this.mapWrapperService.cleanOlLayer('mapInputMeasurementLayer')

    if(this.measurementType == 'distance')
    {
      if(this.measurementPoints.length > 1)   {
        this.renderLines()
        this.length = (turf.length(turf.lineString(this.measurementPoints), {units: 'kilometers'}))*1000
        this.length =  Math.round(this.length  * 1000) / 1000
      } else {  
        this.length = 0
      }
    } else if(this.measurementType == 'area')
    {
      if(this.measurementPoints.length > 2)
      {
        this.length = (turf.length(turf.lineString(this.measurementPoints), {units: 'kilometers'}))*1000
        this.length =  Math.round(this.length  * 1000) / 1000

        this.measurementPoints.push(this.measurementPoints[0])

        let geoJsonFeature = { type:'Feature', properties:{ clientId: uuid(), layerClientId: 'mapInputMeasurementLayer' }, geometry: { type: 'Polygon', coordinates: [this.measurementPoints]} }

        this.area = (turf.area(turf.polygon(geoJsonFeature.geometry.coordinates)))
        this.area = Math.round(this.area * 1000) / 1000

        this.measurementFt = this.mapWrapperService.geoJsonToFeature(geoJsonFeature)[0]
        this.mapWrapperService.addFeatureToOlLayer('mapInputMeasurementLayer', this.measurementFt)

        this.measurementPoints.splice(-1,1)

        this.renderLines()
      } else {
        this.area = 0
        this.length = 0
      }

      if(this.measurementPoints.length == 2)
      {
        let geoJsonFeature = { type:'Feature', properties:{ clientId: uuid(), layerClientId: 'mapInputMeasurementLayer' }, geometry: { type: 'LineString', coordinates: this.measurementPoints} }
        this.measurementFt = this.mapWrapperService.geoJsonToFeature(geoJsonFeature)[0]
        this.mapWrapperService.addFeatureToOlLayer('mapInputMeasurementLayer', this.measurementFt)
      }
    }
    this.renderFeaturePoints()
  }

  renderLines()
  {
    for(let i = 1; i < this.measurementPoints.length; i++)
    {
      let geoJsonFeature = { type:'Feature', properties:{ clientId: uuid(), layerClientId: 'mapInputMeasurementLayer' }, geometry: { type: 'LineString', coordinates: [ this.measurementPoints[i-1], this.measurementPoints[i]]} }
      let lineFt = this.mapWrapperService.geoJsonToFeature(geoJsonFeature)[0]

      let lineLength = (turf.length(turf.lineString([  this.measurementPoints[i-1], this.measurementPoints[i]]), {units: 'kilometers'}))*1000
      lineLength =  Math.round(lineLength * 1000) / 1000

      lineFt.setStyle(new ol.style.Style({
          stroke: new ol.style.Stroke({
            color: 'black',
            width: 1
          }),
          text: new ol.style.Text({
            font: '12px Calibri,sans-serif',
            text:  lineLength + ' m',
            fill:new ol.style.Fill({ color: 'black' }),
            backgroundFill: new ol.style.Fill({ color: 'white' })
          })
      }))
      this.mapWrapperService.addFeatureToOlLayer('mapInputMeasurementLayer', lineFt)
    }
  }

  renderFeaturePoints()
  {
    let activeLayerSrs = this.layerList.getActive().srs

    for(let i = 0; i < this.measurementPoints.length; i++)
    {
      let geoJsonFeature = { type:'Feature', properties:{ clientId: uuid(), layerClientId: 'mapInputMeasurementLayer' }, geometry: { type: 'Point', coordinates: this.measurementPoints[i]} }
      let pointFt = this.mapWrapperService.geoJsonToFeature(geoJsonFeature)[0]

      let projectedCoords: any = []
      if(activeLayerSrs == 'EPSG:4326') projectedCoords = this.measurementPoints[i]
      if(activeLayerSrs == 'EPSG:3857') projectedCoords = this.projectionService.wgsToWebMercator(this.measurementPoints[i])
      if(activeLayerSrs == 'EPSG:23700') projectedCoords = this.projectionService.wgsToEOV(this.measurementPoints[i])

      pointFt.setStyle(new ol.style.Style({
        image: new ol.style.Circle({
          radius: 8,
          fill: null,
          stroke: new ol.style.Stroke({ color: 'red', width: 3})
        }),
        text: new ol.style.Text({
          font: '12px Calibri,sans-serif',
          text:  projectedCoords[0] + ',' + projectedCoords[1],
          fill:new ol.style.Fill({ color: 'black' }),
          backgroundFill: new ol.style.Fill({ color: 'white' }),
          offsetY: -10
        })
      }))
      this.mapWrapperService.addFeatureToOlLayer('mapInputMeasurementLayer', pointFt)
    }
  }

  public removeLastPointFromInput()
  {
    if(this.measurementPoints.length > 0)
    {
      this.measurementPoints.splice(-1,1)
      this.renderFeatures()
    }
  }

  public exitMeasurement()
  {
    this.isMeasurementOn = false
    this.mapWrapperService.cleanOlLayer('mapInputMeasurementLayer')
  }
}
