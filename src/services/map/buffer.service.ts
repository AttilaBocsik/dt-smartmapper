import { Injectable } from '@angular/core';
import { MapInputService } from '../../services/map/map-input.service'
import { AttributeInput } from '../../classes/attribute-input.class'
import { LayerList } from '../../classes/layer-list.class'
import { AttributeInputPage } from '../../pages/attribute-input/attribute-input'
import { MapWrapperService } from './map-wrapper.service';
import { IFeature }   from '../../models/feature.model'

import * as ol from 'openlayers'
import * as turf from '@turf/turf'

@Injectable()
export class BufferService {

  public bufferFeatures : Array<ol.Feature> = []

  constructor(private mapInputService:MapInputService,
    private mapWrapperService:MapWrapperService,
    private layerList:LayerList,
    private attributeInput:AttributeInput)
  {

  }

  public async init()
  {

  }

  public generateBuffers(featureList: Array<ol.Feature>, distance: number)
  {
    this.bufferFeatures = []
    for(let i = 0; i < featureList.length; i++)
    {
      let geoJsonFeature = this.mapWrapperService.featureToGeoJson(featureList[i])
      if(geoJsonFeature.geometry.type.toLowerCase() == 'point')
      {
        let geoJsonBuffer = turf.buffer(turf.point(geoJsonFeature.geometry.coordinates), distance/1000, {units: 'kilometers'})
        this.bufferFeatures.push(this.mapWrapperService.geoJsonToFeature(geoJsonBuffer)[0])
      } else if(geoJsonFeature.geometry.type.toLowerCase() == 'linestring')
      {
        let geoJsonBuffer = turf.buffer(turf.lineString(geoJsonFeature.geometry.coordinates), distance/1000, {units: 'kilometers'})
        this.bufferFeatures.push(this.mapWrapperService.geoJsonToFeature(geoJsonBuffer)[0])
      } else if(geoJsonFeature.geometry.type.toLowerCase() == 'polygon')
      {
        let geoJsonBuffer = turf.buffer(turf.polygon(geoJsonFeature.geometry.coordinates), distance/1000, {units: 'kilometers'})
        this.bufferFeatures.push(this.mapWrapperService.geoJsonToFeature(geoJsonBuffer)[0])
      }
    }
    this.refreshBuffersOnMap()
  }

  private refreshBuffersOnMap()
  {
    this.mapWrapperService.cleanOlLayer('bufferLayer')
    for(let i = 0; i < this.bufferFeatures.length; i++)  this.mapWrapperService.addFeatureToOlLayer('bufferLayer', this.bufferFeatures[i] )
  }

  public deleteBuffers()
  {
    this.mapWrapperService.cleanOlLayer('bufferLayer')
    this.bufferFeatures = []
  }

}
