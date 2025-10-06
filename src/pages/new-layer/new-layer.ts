import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController } from 'ionic-angular';
import { Layer } from '../../classes/layer.class';
import { Project } from '../../classes/project.class';
import { LayerLocalService } from '../../services/layer/layer-local.service';
import { LayerService } from '../../services/layer/layer.service';
import { LayerList } from '../../classes/layer-list.class';
import { ProjectPage } from '../project/project';
import { AttributeSchemaLocalService } from '../../services/attributeSchema/attributeSchema-local.service';
import { MapWrapperService } from '../../services/map/map-wrapper.service';
import { User } from '../../classes/user.class';

@Component({
  selector: 'page-new-layer',
  templateUrl: 'new-layer.html',
})
export class NewLayerPage {
  private name:string = ''
  private featureType:string = ''
  private srs: string = ''
  private attributeSchema: string = ''
  private attributeSchemaList : Array<any> = []
  private projectSRSList: any[] =  [
    {
        projectionTxt: 'WGS84',
        projectionValue: 'EPSG:4326'
    },
    {
        projectionTxt: 'WebMercator',
        projectionValue: 'EPSG:3857'
    },
    {
        projectionTxt: 'EOV',
        projectionValue: 'EPSG:23700'
    }]

  private featureTypeList: any[] = [
    {
        typeTxt: 'Point',
        typeValue: 'Point'
    },
    {
        typeTxt: 'LineString',
        typeValue: 'LineString'
    },
    {
        typeTxt: 'Polygon',
        typeValue: 'Polygon'
    }
]

  constructor(public navCtrl: NavController,
     private alertController:AlertController,
     public navParams: NavParams,
     private project:Project,
     private attributeSchemaLocalService:AttributeSchemaLocalService,
     private layerLocalService:LayerLocalService,
     private layer: Layer,
     private layerList: LayerList,
     private user: User,
     private mapWrapperService:MapWrapperService,
     private layerService:LayerService) {

     }

  async ionViewDidLoad() {
    if(this.user.getIsLoggedIn()) {
      if(this.project.clientId != '') {
        let attributeSchemaRes = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
        if(attributeSchemaRes.success) this.attributeSchemaList = attributeSchemaRes.data.attributeSchemaList

        if(this.attributeSchemaList.length < 1) this.showErrorDialog('Nincs használható attribútumséma! Létesítsen internetkapcsolatot és jelentkezzen be!')
      } else {
        this.showErrorDialog('Nincs megnyitott projekt!')
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  async createClick(event:any)
  {
    if(this.user.getIsLoggedIn()) {
      let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(this.attributeSchema)
      if(getAttrSchemaRes.success){
        let saveRes = await this.layerLocalService.saveUnexisting(this.name, this.featureType, this.srs, this.project.clientId, getAttrSchemaRes.data.attributeSchema)
        if(!saveRes.success) console.error('create layer error.')
        saveRes.data.layer.syncStatus = 'local'
        this.layerList.addLayer(saveRes.data.layer)
        this.mapWrapperService.addVectorLayer({clientId:saveRes.data.layer.clientId, featureList:[]})
        this.navCtrl.setRoot(ProjectPage)
        if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
      } else {
        console.log('no schema!', getAttrSchemaRes)
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  showErrorDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Hiba',
      message: text,
      buttons: [
        {
          text: 'Ok',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })
    alert.present()
  }

}
