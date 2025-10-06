import { Injectable } from '@angular/core';
import { LayerList } from '../../classes/layer-list.class';
import { Project } from '../../classes/project.class';
import { AttributeInput } from '../../classes/attribute-input.class';
import { MapWrapperService } from './map-wrapper.service';
import { NavigationService } from './navigation.service';
import { MapInputMeasurementService } from './map-input-measurement.service';
import { FeatureLocalService } from '../feature/feature-local.service';
import * as ol from 'openlayers'
import * as uuid from 'uuid/v1'
import { AsyncResponse }   from '../../models/async-response.model'
import { IFeature }   from '../../models/feature.model'

@Injectable()
export class MapSelectService {

  public selectedFeatures : Array<ol.Feature> = []

  /**
  * A térképen történő kattintásokat kezelő interaction
  */
  private singleClick : ol.interaction.Select
  public  isClickListenerAdded: boolean = false

  private isSelectBlocked : boolean = false
  constructor(private layerList:LayerList,
    private featureLocalService:FeatureLocalService,
    private navigationService:NavigationService,
    private project:Project,
    private mapInputMeasurementService:MapInputMeasurementService,
    private attributeInput:AttributeInput,
    private mapWrapperService:MapWrapperService)
  {

  }

  async init( ) :Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        this.selectedFeatures = []
        if(!this.addFeatureSingleClickListener()) throw new Error ('addFeatureSingleClickListener was not true!')
        this.mapWrapperService.cleanOlLayer('selectLayer')
        for(let i = 0; i < this.selectedFeatures.length; i++) this.mapWrapperService.addFeatureToOlLayer('selectLayer',this.selectedFeatures[i])
        return resolve(true)
      } catch(ex) {
        console.error('MapSelectService init error: ', ex)
        return resolve(false)
      }
    })
  }

  /**
  * Feliratkozás a térképen történő feature kattintásokra
  */
  /*private addFeatureSingleClickListener()
  {
    this.singleClick = new ol.interaction.Select()
    this.mapWrapperService.map.addInteraction(this.singleClick)
    this.singleClick.on('select', (event:any) => {
      let filteredLayerList = this.layerList.layerList.filter((layer: any) => layer.isInputInProgress == true)
      if(filteredLayerList.length == 0)  this.handleSelection(event)
      this.singleClick.getFeatures().clear()
    })
    return true
  }*/

  private addFeatureSingleClickListener()
  {
    let clickFunc = (evt:any) => {
      let filteredLayerList = this.layerList.layerList.filter((layer: any) => layer.isInputInProgress == true)
      if(filteredLayerList.length == 0 && !this.navigationService.isDestinationSelectOn && !this.mapInputMeasurementService.isMeasurementOn)  this.handleSelection(evt.coordinate)
    }

    this.mapWrapperService.map.on('click', clickFunc)

    return true
  }

  public handleFeatureSelection(feature:any/*geojson*/)
  {
    console.log('handle selection...')
    if(!this.isFeatureSelected(feature.properties.clientId))
    {
      if(this.isSelectBlocked == false){
        feature = this.mapWrapperService.geoJsonToFeature(feature)[0]
        this.mapWrapperService.addFeatureToOlLayer('selectLayer',feature)
        this.selectedFeatures.push(feature)
        this.handleAttributes(feature)
      }
    } else {
      if(this.isSelectBlocked == false) this.removeFeatureFromSelection(feature.properties.clientId)
    }
    return true
  }

  private removeFeatureFromSelection(clientId:string)
  {
    this.selectedFeatures =  this.selectedFeatures.filter((feature:any) => feature.getProperties().clientId != clientId)
    if(this.selectedFeatures.length == 1) this.handleAttributes(this.selectedFeatures[0])
  }

  private isFeatureSelected(clientId:string)
  {
    let filteredFts =  this.selectedFeatures.filter((ft:any) => ft.getProperties().clientId == clientId)
    return filteredFts.length > 0
  }

  private handleSelection(coords:any)
  {
    let clickedOlLayer = this.mapWrapperService.findOlLayer(this.layerList.getActive().clientId)
    if(clickedOlLayer != -1 )
    {
      let ft = clickedOlLayer.getSource().getClosestFeatureToCoordinate( coords )
      if(ft != null)
      {
        let filteredFts =  this.selectedFeatures.filter((feature:any) => feature.getProperties().clientId == ft.getProperties().clientId)

        if(filteredFts.length == 0)
        {
          this.mapWrapperService.addFeatureToOlLayer('selectLayer',ft)
          this.selectedFeatures.push(ft)
          console.log('selected fts:', this.mapWrapperService.featureToGeoJson(this.selectedFeatures[0]))
          this.handleAttributes(ft)
        } else {
          this.selectedFeatures = this.selectedFeatures.filter((feature:any) => feature.getProperties().clientId != ft.getProperties().clientId)
          this.mapWrapperService.cleanOlLayer('selectLayer')
          for(let i = 0; i < this.selectedFeatures.length; i++) this.mapWrapperService.addFeatureToOlLayer('selectLayer',this.selectedFeatures[i])

        }
      }
    }
  }

  public clearSelection()
  {
    this.selectedFeatures = []
    this.mapWrapperService.cleanOlLayer('selectLayer')
  }

  async deleteSelectedFeatures()
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        let deleteFromCloudClientIdArray = []
        let deleteFromLocalClientIdArray = []
        for(let i = 0; i < this.selectedFeatures.length; i++)
        {
          console.log('delete ft: ',  this.selectedFeatures[i].getProperties())
          this.mapWrapperService.removeFeatureFromOlLayer('selectLayer', this.selectedFeatures[i])
          this.mapWrapperService.removeFeatureFromOlLayer( this.selectedFeatures[i].getProperties().layerClientId, this.selectedFeatures[i])

          if( this.selectedFeatures[i].getProperties().attributeId != '') deleteFromCloudClientIdArray.push({clientId: this.selectedFeatures[i].getProperties().clientId, layerClientId: this.selectedFeatures[i].getProperties().layerClientId})
          if( this.selectedFeatures[i].getProperties().attributeId == '') deleteFromLocalClientIdArray.push({clientId: this.selectedFeatures[i].getProperties().clientId, layerClientId: this.selectedFeatures[i].getProperties().layerClientId})

          this.layerList.getByClientId(this.selectedFeatures[i].getProperties().layerClientId).removeFeatures([this.selectedFeatures[i].getProperties().clientId])
        }

        //FIXME: SQLite wont set syncaction...
        /*
        if(deleteClientIdArray.length > 0)
        {
          //let deleteRes = await this.featureLocalService.setSyncActionByClientIdList(deleteClientIdArray, this.layerList.getActive().clientId , this.project.clientId, 'delete')
          //if(!deleteRes.success) return resolve(false)
          //console.log('Setted clientidList:' , await this.featureLocalService.getAllFeatureList( this.layerList.getActive().clientId , this.project.clientId))

          return resolve(true)
        }
        */

        for(let i = 0; i < deleteFromCloudClientIdArray.length; i++)
        {
          let deleteRes = await this.featureLocalService.setSyncAction(deleteFromCloudClientIdArray[i].clientId, deleteFromCloudClientIdArray[i].layerClientId , this.project.clientId, 'delete')
          if(!deleteRes.success) return resolve(false)
        }

        for(let i = 0; i < deleteFromLocalClientIdArray.length; i++)
        {
          let deleteFromLocalRes = await this.featureLocalService.deleteOneFromDb(deleteFromLocalClientIdArray[i].clientId, deleteFromLocalClientIdArray[i].layerClientId , this.project.clientId)
          if(!deleteFromLocalRes.success) return resolve(false)
        }

        this.selectedFeatures = []
        return resolve(true)
      } catch(ex) {
        console.error('MapSelectService deleteSelectedFeatures error: ', ex)
        return resolve(false)
      }
    })
  }

  handleAttributes(feature:any)
  {
    let connectingLayer = this.layerList.getByClientId(feature.getProperties().layerClientId)
    if(this.selectedFeatures.length == 1 ){
      this.attributeInput.processAttributeSchema(connectingLayer.attributeSchema, feature.getProperties().attributes, true)
    } else {
      this.attributeInput.processAttributeSchema(connectingLayer.attributeSchema, [], true)
    }

  }

  getSelectedFeatures()
  {
    return this.selectedFeatures
  }

  setSelectBlocked(block:boolean) {this.isSelectBlocked = block}
}
