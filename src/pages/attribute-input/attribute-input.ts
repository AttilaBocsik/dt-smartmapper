import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController,  ModalController } from 'ionic-angular';
import { Camera, CameraOptions } from '@ionic-native/camera';
import { ImageLocalService } from '../../services/image/image-local.service';
import { ImageLocalDbService } from '../../services/image/image-local-db.service';
//import { Layer } from '../../classes/layer.class';
import { LayerList } from '../../classes/layer-list.class'
import { User } from '../../classes/user.class';
import { Project } from '../../classes/project.class';
import { AttributeInput } from '../../classes/attribute-input.class'
import { FeatureModifyService } from '../../services/map/feature-modify.service'
import { FeatureLocalService } from '../../services/feature/feature-local.service'
import { MeasurementService } from '../../services/map/measurement.service'

import { MapPage } from '../map/map'
import { MapInputService } from '../../services/map/map-input.service'
import { MapSelectService } from '../../services/map/map-select.service'
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import * as uuid from 'uuid';
import { AsyncResponse } from '../../models/async-response.model';
//import { resolve } from 'dns';

@Component({
  selector: 'page-attribute-input',
  templateUrl: 'attribute-input.html',
})
export class AttributeInputPage {
  public photoList: Array<any> = []
  public base64Image: string = '';
  public isInputDisabled: boolean = false

  constructor(public navCtrl: NavController,
    private alertController: AlertController,
    public modalCtrl: ModalController,
    public navParams: NavParams,
    private layerList: LayerList,
    private attributeInput: AttributeInput,
    private mapInputService: MapInputService,
    private mapSelectService: MapSelectService,
    private featureModifyService: FeatureModifyService,
    private featureLocalService: FeatureLocalService,
    private mapWrapperService:MapWrapperService,
    private camera: Camera,
    private project: Project,
    private user: User,
    private measurementService: MeasurementService,
    private imageLocalDbService: ImageLocalDbService,
    private imageLocalService: ImageLocalService) {
  }

  async ionViewDidLoad() {
    if (!this.user.getIsLoggedIn()) this.showErrorDialog('Nincs bejelentkezve!')
    console.log('getlocalImageList', await this.getlocalImageList())
  }

  async ionViewDidLeave() {
    this.mapWrapperService.renderMap()
  }

  async finishInputClick() {
    if (this.attributeInput.feature.properties.clientId == '') {
      let checkAttrsRes = this.attributeInput.isAttributesValid()
      if (checkAttrsRes.success) {
        let saveFtRes = await this.mapInputService.finishInput()
        if (saveFtRes.success) {
          this.attributeInput.feature = saveFtRes.data.feature.geoJsonFeature
          if (this.measurementService.isMeasurementOn) this.measurementService.cancelMeasurement()
        } else {
          this.showErrorDialog('Alkalmazás hiba mentéskor: ' + saveFtRes.message)
        }
        this.layerList.getActive().inputPoints = []
        this.layerList.getActive().isInputInProgress = false
      } else {
        this.showErrorDialog('Hibás attribútumbevitel: ' + checkAttrsRes.attribute.name)
      }
    }
    this.mapWrapperService.renderMap()

  }

  async takePhoto() {
    if (this.attributeInput.feature.properties.clientId != '') {

      const options: CameraOptions = {
        quality: 30, // picture quality
        destinationType: this.camera.DestinationType.DATA_URL,
        encodingType: this.camera.EncodingType.JPEG,
        mediaType: this.camera.MediaType.PICTURE,
        allowEdit: false,
        saveToPhotoAlbum: false,
        targetWidth: 1600,
        targetHeight: 1600
      }
      this.camera.getPicture(options).then(async (imageData: any) => {
        //console.log('cam:', imageData)
        let imageClientId = uuid()
        let base64data = "data:image/jpeg;base64," + imageData
        let reqRes = await this.imageLocalService.addPhoto(this.project.clientId, this.layerList.getActive().clientId, this.attributeInput.feature.properties.clientId, imageClientId, imageClientId, base64data)
        if (reqRes.success) {
          let saveToDbRes = await this.featureLocalService.addLocalImage(this.attributeInput.feature.properties.clientId, this.layerList.getActive().clientId, this.project.clientId, imageClientId)
          if (!saveToDbRes.success) this.showErrorDialog('Fénykép mentése sikertelen!')
          //console.log('attribute-input/feature get one: ', await this.featureLocalService.getOne(this.attributeInput.feature.properties.clientId, this.layerList.getActive().clientId, this.project.clientId))
          let reqResDB = await this.imageLocalDbService.createImage(imageClientId, '', 'new', this.project.clientId, this.layerList.getActive().clientId, this.attributeInput.feature.properties.clientId, this.user.getId())
          if (!reqResDB.success) this.showErrorDialog('Fénykép hozzáadása sikertelen lokális adatbázishoz!')
          if (reqResDB.success) console.log('getlocalImageList', await this.getlocalImageList())
        } else {
          this.showErrorDialog('Fénykép mentése sikertelen!')
        }
      }, (err) => {
        console.log('getPicture error: ', err);
      }).catch(err => { console.log('getPicture(catch) error: ', err) })
    } else {
      this.showErrorDialog('Fényképezés előtt mentse a geometriát és az adatokat!')
    }
  }

  /**
   * Lokális kép fájl lista lekérése aminek a syncAction-ja nem delete.
   * Megjelenítési kép átméretezése
   */
  async getlocalImageList(): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let photoListRes = await this.imageLocalService.getPhotoList(this.project.clientId, this.layerList.getActive().clientId, this.attributeInput.feature.properties.clientId)

        if (photoListRes.success) {
          let photoListArray = photoListRes.data.photoList
          this.photoList = []
          for (let i = 0; i < photoListArray.length; i++) {
            const urlLength = photoListArray[i].nativeURL.length - photoListArray[i].name.length
            const path = photoListArray[i].nativeURL
            let photoNewPath = path.slice(0, urlLength)
            let photoRes = await this.imageLocalService.readFileAsText(photoNewPath, photoListArray[i].name)
            console.log('img client id: ', this.attributeInput.feature.properties.clientId)
            if (photoRes.success && photoRes.data.object.featureUuid == this.attributeInput.feature.properties.clientId  && photoRes.data.object.layerUuid == this.layerList.getActive().clientId) {
              this.generateFromImage(photoRes.data.object.src, 200, 200, 0.4, async data => {
                let smallSize = this.getImageSize(data)
                console.log('Image size: ' + smallSize + ' MB')
                photoRes.data.object.src = data
                let isDeleteRes = await this.isSyncActionDelete(this.project.clientId, this.layerList.getActive().clientId, photoRes.data.object.clientId)
                if (!isDeleteRes) this.photoList.push(photoRes.data.object)
              })
            }
            //console.log('attribute-input/getlocalImageList: Photo list', this.photoList)
          }
          return resolve({ success: true, data: { photoList: this.photoList }, message: '' })
        } else {
          console.log('attribute-input/getlocalImageList error: ', photoListRes.message)
          return resolve({ success: false, data: {}, message: photoListRes.message })
        }
      } catch (ex) {
        console.error('attribute-input/getlocalImageList. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  async finishModificationClick() {
    let modificationRes = await this.featureModifyService.finishModification()

    if (modificationRes.success) this.showSuccessDialog('Sikeres módosítás! ')
    if (!modificationRes.success) {
      if (modificationRes.message == 'geometryError') this.showErrorDialog('Sikertelen módosítás: Hibás geometria!')
      else this.showErrorDialog('Sikertelen módosítás')
    }
    this.mapSelectService.setSelectBlocked(false)
    this.mapWrapperService.renderMap()

  }


  navigateToMap() {
    this.navCtrl.setRoot(MapPage)

  }

  /**
   * Image syncAction módosítása
   * @param photo
   * @param syncAction
   */
  async setSyncActionImage(photo: any, syncAction: string) {
    //console.log('get image list', await this.imageLocalDbService.getImageList(photo.layerClientId, photo.projectClientId))
    let setSyncRes = await this.imageLocalDbService.setSyncAction(photo.clientId, photo.layerClientId, photo.projectClientId, syncAction)
    if (!setSyncRes.success) console.log('attribute-input/Cannot set(syncAction) sync image db: ' + setSyncRes.message)
  }

  /**
   * Ha a syncAction nem delete, akkor igaz a visszatérés
   * @param projectClientId
   * @param layerClientId
   * @param clientId
   */
  async isSyncActionDelete(projectClientId: string, layerClientId: string, clientId: string): Promise<boolean> {
    return new Promise<boolean>(async (resolve: Function) => {
      let syncActionRes = await this.imageLocalDbService.getSyncAction(layerClientId, projectClientId, clientId)
      if (!syncActionRes.success) throw new Error('Cannot get syncAction image: ' + syncActionRes.message)
      if (syncActionRes.data.feature.syncAction === 'delete') return resolve(true)
      return resolve(false)
    })
  }

  showSuccessDialog(text: string) {
    let alert = this.alertController.create({
      title: 'Üzenet',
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

  showErrorDialog(text: string) {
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

  async actionPhoto(photo, index) {
    let alert = this.alertController.create({
      title: 'Művelet',
      message: 'Figyelem a törlés visszavonhatatlan, és a szinkronizáláskor hajtódik végre!',
      buttons: [
        {
          text: 'Kijelőlés teljes törlésre',
          handler: async () => {
            let featureArray: Array<any> = []
            let featureList = await this.featureLocalService.getAllFeatureList(photo.layerUuid, photo.projectUuid)
            if (!featureList.success) throw new Error('Cannot get list none image local db: ' + featureList.message)
            if (featureList.success && featureList.data.featureList.length == 0) console.log('Empty feature list')
            for (let i = 0; i < featureList.data.featureList.length; i++) {
              for (let j = 0; j < featureList.data.featureList[i].images.length; j++) {
                featureArray.push({
                  fileName: featureList.data.featureList[i].images[j].fileName,
                  geometryId: featureList.data.featureList[i].geoJsonFeature.properties.geometryId,
                  clientId: featureList.data.featureList[i].clientId
                })
              }
            }

            featureArray.forEach(async featureElement => {
              if (featureElement.fileName == photo.fileName) {
                let setSyncActionRes = await this.imageLocalDbService.setSyncAction(featureElement.fileName, photo.layerUuid, photo.projectUuid, 'delete')
                if (!setSyncActionRes.success) console.log('attribute-input/Cannot delete image from images db: ' + setSyncActionRes.message)
                console.log('getlocalImageList', await this.getlocalImageList())
              }
            })
          }
        },
        {
          text: 'Mégse',
          handler: () => {

          }
        }
      ]
    })
    alert.present()
  }

  generateFromImage(img, MAX_WIDTH: number = 700, MAX_HEIGHT: number = 700, quality: number = 1, callback) {
    var canvas: any = document.createElement("canvas");
    var image = new Image();

    image.onload = () => {
      var width = image.width;
      var height = image.height;

      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
      }
      canvas.width = width;
      canvas.height = height;
      var ctx = canvas.getContext("2d");

      ctx.drawImage(image, 0, 0, width, height);

      // IMPORTANT: 'jpeg' NOT 'jpg'
      var dataUrl = canvas.toDataURL('image/jpeg', quality);

      callback(dataUrl)
    }
    image.src = img;
  }

  getImageSize(data_url) {
    var head = 'data:image/jpeg;base64,';
    return ((data_url.length - head.length) * 3 / 4 / (1024 * 1024)).toFixed(4);
  }

  /*finishInputClick()
  {
    this.navCtrl.setRoot(MapPage)
  }*/

}
