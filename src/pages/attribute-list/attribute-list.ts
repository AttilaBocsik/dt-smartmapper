import { Component } from '@angular/core';
import { NavController, NavParams } from 'ionic-angular';
import { LayerList } from '../../classes/layer-list.class'
import { Layer } from '../../classes/layer.class'
import { Project } from '../../classes/project.class'
import { IFeature } from '../../models/feature.model'
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { MapSelectService } from '../../services/map/map-select.service'
import { FeatureLocalService } from '../../services/feature/feature-local.service'

@Component({
  selector: 'page-attribute-list',
  templateUrl: 'attribute-list.html',
})

export class AttributeListPage {

  public selectedLayer : Layer
  public searchType : string = "active"
  public customSearchLayers : Array<string> = []
  public selectedLayers : Array<string> = []
  public selectedFeatures : Array< {layerClientId:string, layerName:string, featureList: Array<IFeature>} > = []

  public lastSearchText :string = ''

  constructor(public navCtrl: NavController,
  private layerList:LayerList,
  private mapWrapperService:MapWrapperService,
  private mapSelectService:MapSelectService,
  private project:Project,
  private featureLocalService:FeatureLocalService,
  public navParams: NavParams) {
    this.selectedLayer = new Layer()
    this.selectedLayer.name= ''
  }

  async ionViewDidLoad() {
    if(this.selectedLayer.name == '') {
      this.selectedLayers.push(this.layerList.getActive().clientId)
    }
  }

  async attributeClick(feature:any)
  {
    this.mapSelectService.handleFeatureSelection({
      type:'Feature',
      geometry: feature.geoJsonFeature.geometry,
      properties: feature.geoJsonFeature.properties
    })
  }

  async activeAttrSearchClick()
  {
    this.searchType = "active"
    this.lastSearchText = ''
  }

  async allAttrSearchClick()
  {
    this.searchType = "all"
    this.lastSearchText = ''
  }

  async customAttrSearchClick()
  {
    this.searchType = "custom"
    this.lastSearchText = ''
  }

  async searchAttrs(searchText:string)
  {
    if(searchText.length > 0 && this.lastSearchText != searchText)
    {
      this.lastSearchText = searchText
      this.mapSelectService.clearSelection()
      this.selectedFeatures = []
      if(this.searchType == 'active')
      {
          this.selectedLayers = [ this.layerList.getActive().clientId ]
      } else if(this.searchType == 'all') {
        this.selectedLayers = [  ]
        for(let i = 0; i < this.layerList.layerList.length; i++) this.selectedLayers.push(this.layerList.layerList[i].clientId)
      }
      for(let i = 0; i < this.selectedLayers.length; i++)
      {
        let featureSearchRes = await this.featureLocalService.searchInLayer( this.selectedLayers[i],  this.project.clientId, searchText)
        if(featureSearchRes.success)
        {
          let ftListToPush: Array<IFeature> = []
          for(let j = 0; j < featureSearchRes.data.featureList.length; j++) {
            featureSearchRes.data.featureList[j].geoJsonFeature.properties.clientId = featureSearchRes.data.featureList[j].clientId
            featureSearchRes.data.featureList[j].geoJsonFeature.properties.layerClientId = this.selectedLayers[i]
            ftListToPush.push( featureSearchRes.data.featureList[j])
          }
          this.selectedFeatures.push({layerClientId: this.selectedLayers[i], layerName:this.layerList.getByClientId(this.selectedLayers[i]).name, featureList: ftListToPush})
        }
      }
    }
  }

}
