import { Component } from '@angular/core';
import { NavController, NavParams } from 'ionic-angular';
import { MapSelectService } from '../../services/map/map-select.service'
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { ProjectionService } from '../../services/projection.service'
import { LayerList } from '../../classes/layer-list.class'

import * as ol from 'openlayers'
import * as turf from '@turf/turf'

@Component({
  selector: 'page-measurements',
  templateUrl: 'measurements.html',
})
export class MeasurementsPage {

  private featureToMeasure : ol.Feature
  private featureType = ''

  private singleMeasurements :any = {
    length: 0,
    area: 0,
    centroid:[0,0]
  }
  constructor(public navCtrl: NavController,
    public navParams: NavParams,
    private mapWrapperService:MapWrapperService,
    private layerList:LayerList,
    private projectionService:ProjectionService,
    private mapSelectService:MapSelectService) {

  }

  ionViewDidLoad() {
    this.featureToMeasure = this.mapSelectService.selectedFeatures[0]
    let geoJsonFeature = this.mapWrapperService.featureToGeoJson(this.featureToMeasure)

    this.featureType = geoJsonFeature.geometry.type.toLowerCase()
    let currentSrs = this.layerList.getByClientId(geoJsonFeature.properties.layerClientId).srs

    if(geoJsonFeature.geometry.type.toLowerCase()=='point')
    {
      this.singleMeasurements.centroid = geoJsonFeature.geometry.coordinates
    } else if(geoJsonFeature.geometry.type.toLowerCase()=='linestring')
    {
      let turfCalcRes = (turf.length(turf.lineString(geoJsonFeature.geometry.coordinates), {units: 'kilometers'}))*1000
      this.singleMeasurements.length =  Math.round(turfCalcRes * 1000) / 1000
      this.singleMeasurements.centroid = turf.centroid(turf.lineString(geoJsonFeature.geometry.coordinates)).geometry.coordinates
    } else if(geoJsonFeature.geometry.type.toLowerCase()=='polygon')
    {
      let turfCalcRes = (turf.length(turf.polygon(geoJsonFeature.geometry.coordinates), {units: 'kilometers'}))*1000
      this.singleMeasurements.length =  Math.round(turfCalcRes * 1000) / 1000

      turfCalcRes = (turf.area(turf.polygon(geoJsonFeature.geometry.coordinates)))
      this.singleMeasurements.area = Math.round(turfCalcRes * 1000) / 1000
      this.singleMeasurements.centroid = turf.centroid(turf.polygon(geoJsonFeature.geometry.coordinates)).geometry.coordinates
    }

    if(currentSrs == 'EPSG:3857') this.singleMeasurements.centroid = this.projectionService.wgsToWebMercator(this.singleMeasurements.centroid)
    if(currentSrs == 'EPSG:23700') this.singleMeasurements.centroid = this.projectionService.wgsToEOV(this.singleMeasurements.centroid)
  }

}
