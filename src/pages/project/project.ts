import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController,LoadingController } from 'ionic-angular';
import { Project } from '../../classes/project.class'
import { ProjectList } from '../../classes/project-list.class'
import { LayerList } from '../../classes/layer-list.class'
import { ProjectListPage } from '../project-list/project-list'
import { FeatureLocalService } from '../../services/feature/feature-local.service';
import { LayerLocalService } from '../../services/layer/layer-local.service';
import { LayerCloudService } from '../../services/layer/layer-cloud.service';
import { LayerService } from '../../services/layer/layer.service';
import { ProjectService } from '../../services/project/project.service';
import { ProjectLocalService } from '../../services/project/project-local.service';
import { ProjectCloudService } from '../../services/project/project-cloud.service';
import { User } from '../../classes/user.class';
import { MapWrapperService } from '../../services/map/map-wrapper.service';
import { AppManagerService } from '../../services/app-manager.service';
import { MapSelectService } from '../../services/map/map-select.service'
import { MapInputService } from '../../services/map/map-input.service'
import { NavigationService } from '../../services/map/navigation.service'
import { FeatureModifyService } from '../../services/map/feature-modify.service'
import { Layer } from '../../classes/layer.class'
import { NewLayerPage } from '../new-layer/new-layer'
import { ImageLocalDbService } from '../../services/image/image-local-db.service'
import { ImageCloudService } from '../../services/image/image-cloud.service'
import { ImageLocalService } from '../../services/image/image-local.service';

@Component({
  selector: 'page-project',
  templateUrl: 'project.html',
})
export class ProjectPage {

  constructor(public navCtrl: NavController,
    public loadingCtrl: LoadingController,
    private alertController:AlertController,
    private project:Project,
    private featureLocalService:FeatureLocalService,
    private layerList:LayerList,
    private layerService:LayerService,
    private projectList:ProjectList,
    private projectService:ProjectService,
    private projectLocalService:ProjectLocalService,
    private projectCloudService:ProjectCloudService,
    private layerLocalService:LayerLocalService,
    private layerCloudService:LayerCloudService,
    private user: User,
    private mapWrapperService:MapWrapperService,
    private mapSelectService:MapSelectService,
    private mapInputService:MapInputService,
    private navigationService:NavigationService,
    private appManagerService:AppManagerService,
    private featureModifyService:FeatureModifyService,
    private imageCloudService: ImageCloudService,
    private imageLocalDbService: ImageLocalDbService,
    private imageLocalService: ImageLocalService,
    public navParams: NavParams) {

  }

  ionViewDidLoad() {

  }

  async syncClick(event:any)
  {
    if(this.user.getIsLoggedIn()) {
      if(this.appManagerService.isOnline) {
        let loading = this.loadingCtrl.create({ content: this.project.syncMessage })
        loading.present()
        let syncRes = await this.projectService.sync(this.project.uuid, this.project.clientId)
        if(!syncRes.success) this.showErrorDialog('Sync error!')
        else this.showSuccessDialog('Successful synchronization!')

        await this.mapWrapperService.init()
        await this.mapSelectService.init()
        await this.navigationService.init()
        await this.mapInputService.init()

        loading.dismiss()
      } else {
        this.showErrorDialog('Nincs internetkapcsolat!')
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  setActive(clientId:string)
  {
    if(this.user.getIsLoggedIn()) {
      this.layerList.setActive(clientId)
      this.mapSelectService.clearSelection()
    if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  async syncLayerClick(layer:Layer)
  {
    if(this.user.getIsLoggedIn()) {
      if(this.appManagerService.isOnline) {
        let loading = this.loadingCtrl.create({ content: 'Szinkronizálás...' })
        loading.present()
        let syncRes = await this.layerService.sync( layer.uuid, layer.clientId, this.project.clientId)
        if(!syncRes.success) this.showErrorDialog('Szinkronizálás nem sikerült!')
        if(syncRes.success) this.showSuccessDialog('Szinkronizálás sikerült!')
        loading.dismiss()

        loading = this.loadingCtrl.create({ content: 'Projekt betöltése...' })
        loading.present()
        await this.projectService.open(this.project.uuid, this.project.clientId)
        await this.mapWrapperService.init()
        await this.mapSelectService.init()
        await this.navigationService.init()
        await this.mapInputService.init()
        loading.dismiss()

      } else {
        this.showErrorDialog('Nincs internetkapcsolat!')
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  newLayerClick()
  {
      this.navCtrl.push(NewLayerPage)
  }

  //====Layer opacity====

  changeLayerOpacity(layer:Layer)
  {
    console.log('set opacity: ', layer)
    this.mapWrapperService.setLayerOpacity(layer.clientId, layer.opacity)
  }

  //====Layer Z-index thingz====
  increaseLayerZIndex(layerClientId:string)
  {
    this.layerList.increaseZIndex(layerClientId)
    if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
  }

  decreaseLayerZIndex(layerClientId:string)
  {
    this.layerList.decreaseZIndex(layerClientId)
    if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
  }

  //====Delete layer thingz====

  async deleteLayerClick(layer:any)
  {
    let alertBtns : any = [
      {
        text: 'Cancel',
        role: 'cancel',
        handler: data => {

        }
      }
    ]

    if(this.user.getIsLoggedIn()) {

      if(this.project.syncStatus != 'cloud' && layer.syncStatus != 'cloud') alertBtns.push({ text: 'Lokális törlés',  handler: async (data:any)  =>  { await this.deleteLayerFromLocal(layer) }  })

      if(this.appManagerService.isOnline) {

        if(this.project.syncStatus =='synced' && (layer.syncStatus =='cloud' || layer.syncStatus =='synced'))   alertBtns.push({ text: 'Cloud törlés', handler: async (data:any) => { await this.deleteLayerFromCloud(layer) }  })

        if(this.project.syncStatus =='synced' && layer.syncStatus =='synced')  alertBtns.push({ text: 'Teljes törlés', handler: async (data:any) => { await this.deleteLayer(layer) } })

      }

      this.mapSelectService.clearSelection()

    }

    let alert = this.alertController.create({   title: 'Réteg törlése', buttons: alertBtns   })
    alert.present()
  }

  async deleteLayerFromCloud(layer:any)
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Törlés...' })
      loading.present()
      let deleteRes = await this.layerCloudService.deleteFromCloud(this.project.uuid, layer.uuid)
      if(deleteRes.success) {
        if(layer.syncStatus == 'synced') {
          this.layerLocalService.setUuid(layer.clientId, '', this.project.clientId)
          this.layerList.setSyncStatus(layer.clientId, 'local')
        } else {
          this.layerList.removeLayer(layer.clientId)
        }
        if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
      } else {
        this.showErrorDialog('Törlés sikertelen.')
      }
      loading.dismiss()
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  async deleteLayerFromLocal(layer:any)
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Törlés...' })
      loading.present()
      let deleteRes = await this.layerLocalService.deleteFromDb(layer.clientId, this.project.clientId)
      if(deleteRes.success) {
        if(layer.syncStatus == 'synced') {
          this.layerList.setSyncStatus(layer.clientId, 'cloud')
          this.mapWrapperService.removeVectorLayer(layer.clientId)
          await this.featureLocalService.deleteFromDbByLayer(this.project.clientId, layer.clientId )
          console.log('Image delete from DB By Layer',await this.imageLocalDbService.deleteImageFromDbByLayer(this.project.clientId, layer.clientId))
          console.log('Image delete from file By Layer', await this.imageLocalService.deleteImageFromLocalByLayer(this.project.clientId, layer.clientId))
          await this.layerLocalService.setClientId(layer.clientId, '',  this.project.clientId)
        } else {
          await this.layerLocalService.deleteFromDb(layer.clientId, this.project.clientId)
          this.mapWrapperService.removeVectorLayer(layer.clientId)
          await this.featureLocalService.deleteFromDbByLayer(this.project.clientId, layer.clientId )
          console.log('Image delete from DB By Layer',await this.imageLocalDbService.deleteImageFromDbByLayer(this.project.clientId, layer.clientId))
          console.log('Image delete from file By Layer', await this.imageLocalService.deleteImageFromLocalByLayer(this.project.clientId, layer.clientId))
          this.layerList.removeLayer(layer.clientId)
        }
        if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
        loading.dismiss()
      } else {
        this.showErrorDialog('Törlés sikertelen.')
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  async deleteLayer(layer:any)
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Teljes törlés...' })
      loading.present()
      let deleteRes = await this.layerCloudService.deleteFromCloud(this.project.uuid, layer.uuid)
      if(deleteRes.success) {
        await this.layerLocalService.deleteFromDb(layer.clientId, this.project.clientId)
        this.mapWrapperService.removeVectorLayer(layer.clientId)
        await this.featureLocalService.deleteFromDbByLayer(this.project.clientId, layer.clientId )
        console.log('Image delete from DB By Layer',await this.imageLocalDbService.deleteImageFromDbByLayer(this.project.clientId, layer.clientId))
        console.log('Image delete from file By Layer', await this.imageLocalService.deleteImageFromLocalByLayer(this.project.clientId, layer.clientId))
        this.layerList.removeLayer(layer.clientId)
        if(typeof this.mapWrapperService.map.getLayers != 'undefined') this.mapWrapperService.adjustZIndexes()
      } else {
        this.showErrorDialog('Törlés sikertelen.')
      }
      loading.dismiss()
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }
  //====Delete project thingz====

  async deleteProjectClick()
  {
    let alertBtns : any = [
      {
        text: 'Cancel',
        role: 'cancel',
        handler: data => {

        }
      }
    ]

    if(this.user.getIsLoggedIn()) {
      if(this.project.syncStatus != 'cloud') alertBtns.push({ text: 'Remove from device',  handler: async (data:any)  =>  { await this.deleteProjectFromLocal()  }  })

      if(this.appManagerService.isOnline) {
        if(this.project.syncStatus =='synced')
        {
          alertBtns.push({ text: 'Remove from cloud', handler: async (data:any) => { await this.deleteProjectFromCloud() }  })
          alertBtns.push({ text: 'Complete remove', handler: async (data:any) => { await this.deleteProject() } })
        }
      }
    }

    let alert = this.alertController.create({   title: 'Remove project', buttons: alertBtns   })
    alert.present()
  }

  async deleteProject()
  {
    if(this.user.getIsLoggedIn()) {
      if(this.appManagerService.isOnline) {
        let loading = this.loadingCtrl.create({ content: 'Complete remove' })
        loading.present()
        let deleteRes = await this.projectService.del(this.project.uuid, this.project.clientId)
        if(deleteRes.success) {
          await this.projectService.prepareProjectList()
          await this.mapWrapperService.init()
          this.navCtrl.setRoot(ProjectListPage)
        } else {
          this.showErrorDialog('Remove failed!')
        }
        loading.dismiss()
      } else {
        this.showErrorDialog('Connection failure!')
      }
    } else {
      this.showErrorDialog('You are not logged in!')
    }
  }

  async deleteProjectFromLocal()
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Remove...' })
      loading.present()
      let deleteRes = await this.projectLocalService.deleteFromDb(this.project.clientId)
      if(deleteRes.success) {
        await this.featureLocalService.deleteFromDbByProject(this.project.clientId)
        await this.layerLocalService.deleteFromDbByProject(this.project.clientId)
        await this.project.close()
        this.layerList.layerList = []
        await this.projectService.prepareProjectList()
        await this.mapWrapperService.init()
        this.navCtrl.setRoot(ProjectListPage)
      } else {
        this.showErrorDialog('Remove failed!')
      }
      loading.dismiss()
    } else {
      this.showErrorDialog('You are not logged in!')
    }
  }

  async deleteProjectFromCloud()
  {
    if(this.user.getIsLoggedIn()) {
      let loading = this.loadingCtrl.create({ content: 'Remove...' })
      loading.present()
      let deleteRes =await this.projectCloudService.deleteFromCloud(this.project.uuid)
      if(deleteRes.success) {
        await this.layerLocalService.removeUuidByProject(this.project.clientId)
        await this.project.close()
        this.layerList.layerList = []
        await this.projectService.prepareProjectList()
        await this.mapWrapperService.init()
        this.navCtrl.setRoot(ProjectListPage)
      } else {
        this.showErrorDialog('Remove failed!')
      }
      loading.dismiss()
    } else {
      this.showErrorDialog('You are not logged in!')
    }
  }

 //====Dialog=====
  showErrorDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Error',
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

  //====Dialog=====
   showSuccessDialog(text:string)
   {
     let alert = this.alertController.create({
       title: 'Message',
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
   async showLayerSettings(layer:any){
    let alertBtns : any = [
      {
        text: 'Sync layer',
        cssClass: 'primary',
        handler: async (data:any) => { await this.syncLayerClick(layer) }
      },
      {
        text: 'Remove layer',
        cssClass: 'danger',
        handler: async (data:any) => { await this.deleteLayerClick(layer) }
      },
      {
        text: 'Cancel',
        role: 'cancel',
        cssClass: 'secondary',
        handler: data => {

        }
      }
    ]
    let alert = this.alertController.create({   title: 'Layer settings', buttons: alertBtns   })
    alert.present()
   }


}
