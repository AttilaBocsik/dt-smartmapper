import { Injectable } from '@angular/core';
import { LayerList } from '../../classes/layer-list.class';
import { Project } from '../../classes/project.class';
import { MapWrapperService } from './map-wrapper.service';
import { AsyncResponse }   from '../../models/async-response.model'
import { PositionService } from '../position.service'

import * as ol from 'openlayers'
import * as turf from '@turf/turf'
import * as uuid from 'uuid/v1'

@Injectable()
export class NavigationService {

  public destinationPoint : any = null
  private directionLine : ol.Feature = null
  public isNavigationOn : boolean = false
  public isDestinationSelectOn : boolean = false
  private positionSubscription : any = null

  private destFeature : ol.Feature = null

  private distanceFromDestination : number = 0

  constructor(private layerList:LayerList,
    private project:Project,
    private positionService:PositionService,
    private mapWrapperService:MapWrapperService)
  {

  }

  async init( ) :Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        this.mapWrapperService.map.on('click', (evt:any) => {
          if(this.isDestinationSelectOn)
          {
            var coordinates = ol.proj.transform(evt.coordinate, 'EPSG:3857', 'EPSG:4326')
            this.prepareDestinationPoint(coordinates)
          }
        })
        return resolve(true)
      } catch(ex) {
        console.error('NavigationService init error: ', ex)
        return resolve(false)
      }
    })
  }

  prepareDestinationPoint(coordinates: any)
  {
    this.destinationPoint = coordinates
    this.destFeature = new ol.Feature({
      geometry: new ol.geom.Point(ol.proj.transform(this.destinationPoint, 'EPSG:4326', 'EPSG:3857'))
    })
    if(this.destFeature != null) this.mapWrapperService.cleanOlLayer('navigationLayer')
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', this.destFeature)
  }

  public stopNavigation()
  {
    this.mapWrapperService.cleanOlLayer('navigationLayer')
    this.destinationPoint = null
    this.directionLine = null
    this.isNavigationOn = false
    if(this.positionSubscription != null) this.positionSubscription.unsubscribe()
  }

  public refreshNavigation(position:[number,number], destination:[number,number])
  {
    if(this.directionLine != null) this.mapWrapperService.removeFeatureFromOlLayer('navigationLayer',this.directionLine)
    this.drawDestinationLine(position, destination)
    let from : any = turf.point(position)
    let to : any = turf.point(destination)
    let options : any = {units: 'kilometers'}
    this.distanceFromDestination = turf.distance(from, to, options)*1000
  }

  public startNavigation():AsyncResponse
  {
    let actualPosition = this.positionService.getPosition()
    if( actualPosition[0] != -1000 && actualPosition[1] != -1000 )
    {
      if(this.positionService.getPosition)
      this.mapWrapperService.cleanOlLayer('navigationLayer')
      this.drawDestination(this.destinationPoint)
      this.drawDestinationLine(actualPosition,this.destinationPoint)
      this.isNavigationOn = true
      this.isDestinationSelectOn = false

      this.positionSubscription = this.positionService.position.subscribe((data:any) => {
        this.refreshNavigation(data, this.destinationPoint)
      })
      return {success:true, data:{}, message:''}
    } else {
      return {success:false, data:{}, message:'noPosition'}
    }
  }

  private drawDestinationLine(fromPoint:any, toPoint:any)
  {
    let lineString = new ol.geom.LineString([fromPoint, toPoint])
    lineString.transform('EPSG:4326', 'EPSG:3857')
    lineString = new ol.Feature(lineString)

    let style = new ol.style.Style({
      stroke: new ol.style.Stroke({
        color: 'navy',
        width: 2
      })
    })

    lineString.setStyle(style)

    lineString.set('clientId', 'directionLineFeature')
    this.directionLine = lineString

    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', lineString)
  }

  private drawDestination(center:any)
  {
    let circle1 = this.createPolygonCircle(center, 10)
    let circle2 = this.createPolygonCircle(center, 20)
    let circle3 = this.createPolygonCircle(center, 40)

    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', circle1)
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', circle2)
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', circle3)

    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', this.getLabelFeature(circle1, '10m'))
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', this.getLabelFeature(circle2, '20m'))
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', this.getLabelFeature(circle3, '40m'))

    let lineStringCross: Array<ol.Feature> = this.createLineStringCross(center, 1)

    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', lineStringCross[0])
    this.mapWrapperService.addFeatureToOlLayer('navigationLayer', lineStringCross[1])
    console.log('Get label position:', lineStringCross)
  }

  createPolygonCircle(center:any, radiusInMeters:number)
  {
    let pointList : Array<any> = []

    for(let i = -180; i <= 180; i = i+5)
    {
      let point :any = turf.point(center)
      let distance :any= radiusInMeters/1000
      let bearing :any= i
      let options:any = {units: 'kilometers'}

      let destination = turf.destination(point, distance, bearing, options)
      if(i==0) console.log('circlePoint:', destination)
      pointList.push(destination.geometry.coordinates)
    }
    if(pointList.length > 0) pointList.push(pointList[0])

    let polygonFeature = new ol.geom.Polygon([pointList])
    polygonFeature.transform('EPSG:4326', 'EPSG:3857')

    polygonFeature = new ol.Feature(polygonFeature)

    let style =  new ol.style.Style({
      stroke: new ol.style.Stroke({
        color: 'red',
        lineDash: [2],
        width: 2
      })
    })

    polygonFeature.setStyle(style)

    return polygonFeature
  }

  createLineStringCross(center:any, sizeInMeters:number)
  {
    let lineString1Points : Array<any> = []
    let lineString2Points : Array<any> = []

    let point :any = turf.point(center)
    let distance :any = sizeInMeters/1000
    let options :any = {units: 'kilometers'}

    let destination = turf.destination(point, distance, -90, options)
    lineString1Points.push(destination.geometry.coordinates)

    destination = turf.destination(point, distance, 90, options)
    lineString1Points.push(destination.geometry.coordinates)

    destination = turf.destination(point, distance, 0, options)
    lineString2Points.push(destination.geometry.coordinates)

    destination = turf.destination(point, distance, 180, options)
    lineString2Points.push(destination.geometry.coordinates)

    let lineString1 = new ol.geom.LineString(lineString1Points)
    lineString1.transform('EPSG:4326', 'EPSG:3857')
    lineString1 = new ol.Feature(lineString1)

    let lineString2 = new ol.geom.LineString(lineString2Points)
    lineString2.transform('EPSG:4326', 'EPSG:3857')
    lineString2 = new ol.Feature(lineString2)

    return [lineString1, lineString2]
  }

  getLabelFeature(circlePolygon:ol.Feature, text:string)
  {
    let geomPoints = circlePolygon.getGeometry().getCoordinates()[0]
    let geomPoint = geomPoints[Math.round(geomPoints.length/2)-1]

    let olFt = new ol.Feature({
      geometry: new ol.geom.Point(geomPoint)
    })

    let style = new ol.style.Style({
      text: new ol.style.Text({
        offsetY:-3,
        text:text
      })
    })

    olFt.setStyle(style)
    return olFt
  }

}
