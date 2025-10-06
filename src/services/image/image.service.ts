import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model';
import { ImageLocalDbService } from './image-local-db.service';
import { ImageCloudService } from './image-cloud.service';
import { ImageLocalService } from './image-local.service';
import { Project } from '../../classes/project.class';
import { FeatureLocalService } from '../feature/feature-local.service';
import { User } from '../../classes/user.class';

@Injectable()
export class ImageService {

  constructor(private project: Project,
    private imageLocalDbService: ImageLocalDbService,
    private imageCloudService: ImageCloudService,
    private imageLocalService: ImageLocalService,
    private featureLocalService: FeatureLocalService,
    private user: User) { }

  /**
  * Sync image list
  */
  async syncImagesListCloudLocal(projectClientUuid: any, layerClientUuid: any, projectUuid: any, layerUuid: any): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        //let syncNewImagesRes = await this.syncNewImages(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
        //if (!syncNewImagesRes.success) throw new Error('Cannot sync new image: ' + syncNewImagesRes.message)

        //let syncDeleteImagesRes = await this.syncDeletedImages(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
        //if (!syncDeleteImagesRes.success) throw new Error('Cannot sync deleted images: ' + syncDeleteImagesRes.message)

        //let syncDeletedImagesClientRes = await this.syncDeletedImagesClient(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
        //if (!syncDeletedImagesClientRes.success) throw new Error('Cannot sync deleted images for Client: ' + syncDeletedImagesClientRes.message)

        //let syncDownloadImagesCloudRes = await this.syncDownloadImagesCloud(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
        //if (!syncDownloadImagesCloudRes.success) throw new Error('Cannot sync download images for Cloud: ' + syncDownloadImagesCloudRes.message)

        return resolve({ success: true, data: {}, message: '' })
      } catch (ex) {
        //TODO: Log service integration
        console.error('ImageService/syncImagesListCloudLocal error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /**
   * Új fényképek feltöltése cloud-ba
   * @param projectClientId
   * @param layerClientId
   */
  async syncNewImages(projectClientId: any, layerClientId: any, projectUuid: any, layerUuid: any): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let numFor = 0
        let newImages = await this.imageLocalDbService.getImageListBySyncAction(layerClientId, projectClientId, 'new')
        if (!newImages.success) throw new Error('Cannot get list new image local db: ' + newImages.message)
        if (newImages.data.imageList.length > 0) {
          for (let i = 0; i < newImages.data.imageList.length; i++) {
            if (newImages.data.imageList[i].uuid == '') {
              let imageObjectListRes = await this.getImageObjectList(newImages.data.imageList[i].projectClientId, newImages.data.imageList[i].layerClientId, newImages.data.imageList[i].featureClientId)
              if (!imageObjectListRes.success) throw new Error('Cannot get list image object: ' + imageObjectListRes.message)
              if (imageObjectListRes.success) {
                for (let j = 0; j < imageObjectListRes.data.photoList.length; j++) {
                  if (imageObjectListRes.data.photoList[j].clientId == newImages.data.imageList[i].clientId) {
                    let featureRes = await this.featureLocalService.getOne(imageObjectListRes.data.photoList[j].featureUuid, newImages.data.imageList[i].layerClientId, newImages.data.imageList[i].projectClientId)
                    if (!featureRes.success) throw new Error('Cannot get one feature: ' + featureRes.message)
                    if (featureRes.message != 'featureNotFound') {
                      let syncRes = await this.imageCloudService.create(projectUuid, layerUuid, featureRes.data.feature.geoJsonFeature.properties.geometryId, imageObjectListRes.data.photoList[j])
                      if (!syncRes.success) throw new Error('Cannot sync new image: ' + syncRes.message)
                      if (typeof syncRes.data.image.uuid != 'undefined' && syncRes.success == true) {
                        numFor++
                        let setUuidRes = await this.imageLocalDbService.setUuid(newImages.data.imageList[i].clientId, newImages.data.imageList[i].layerClientId, newImages.data.imageList[i].projectClientId, syncRes.data.image.uuid)
                        if (!setUuidRes.success) throw new Error('Cannot set(uuid) sync image db: ' + setUuidRes.message)
                        let setSyncRes = await this.imageLocalDbService.setSyncAction(newImages.data.imageList[i].clientId, newImages.data.imageList[i].layerClientId, newImages.data.imageList[i].projectClientId, 'none')
                        if (!setSyncRes.success) throw new Error('Cannot set(syncAction) sync image db: ' + setSyncRes.message)
                      }
                    }
                  }
                }
              }
            }
          }
          console.log('Sync: upload ' + numFor + ' image')
          return resolve({ success: true, data: {}, message: '' })
        } else {
          console.log('Sync: no queue to upload')
          return resolve({ success: true, data: {}, message: '' })
        }
        //console.log('image db list', await this.imageLocalDbService.getImageList(layerClientId, projectClientId))

      } catch (ex) {
        //TODO: Log service integration
        console.error('imageService/syncNewImages error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /**
   * A törlendő képek törlése cloud-ból majd lokális adatbázisból és fájlrendszerből.
   * @param projectClientId
   * @param layerClientId
   */
  async syncDeletedImages(projectClientId: any, layerClientId: any, projectUuid: any, layerUuid: any): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let numFor = 0
        let deleteImages = await this.imageLocalDbService.getImageListBySyncAction(layerClientId, projectClientId, 'delete')
        if (!deleteImages.success) throw new Error('Cannot get list delete image local db: ' + deleteImages.message)
        //console.log('Torlendo lista', deleteImages)
        if (deleteImages.success && typeof deleteImages.data.imageList.length != 'undefined' && deleteImages.data.imageList.length != 0) {
          let featureArray: Array<any> = []
          let featureList = await this.featureLocalService.getAllFeatureList(layerClientId, projectClientId)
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
          for (let i = 0; i < 1; i++) {
            if (deleteImages.data.imageList[0].uuid != '') {
              featureArray.forEach(async featureElement => {
                if (featureElement.fileName == deleteImages.data.imageList[0].clientId) {
                  //cloud delete image
                  let delCloudRes = await this.imageCloudService.delete(projectUuid, layerUuid, featureElement.geometryId, deleteImages.data.imageList[0].uuid)
                  if (!delCloudRes.success) return resolve({ success: false, data: {}, message: delCloudRes.message })
                  if (delCloudRes.success) {
                    //local delete image
                    let delLocRes = await this.imageLocalService.removePhoto(deleteImages.data.imageList[0].projectClientId, deleteImages.data.imageList[0].layerClientId,
                      deleteImages.data.imageList[0].featureClientId, deleteImages.data.imageList[0].clientId)
                    if (!delLocRes.success) return resolve({ success: false, data: {}, message: delLocRes.message })
                    if (delLocRes) {
                      //images db delete image
                      let delLocDbRes = await this.imageLocalDbService.deleteImage(deleteImages.data.imageList[0].clientId)
                      if (!delLocDbRes.success) return resolve({ success: false, data: {}, message: delLocDbRes.message })
                      if (delLocDbRes) {
                        //feature db delete image
                        let delLocFeatDbRes = await this.featureLocalService.deleteLocalImage(featureElement.clientId, deleteImages.data.imageList[0].layerClientId,
                          deleteImages.data.imageList[0].projectClientId, featureElement.fileName)
                        if (!delLocFeatDbRes.success) return resolve({ success: false, data: {}, message: delLocFeatDbRes.message })
                        if (delLocFeatDbRes) {
                          numFor++
                          console.log('Sync: delete total ' + numFor + ' image')
                          return resolve({ success: true, data: {}, message: '' })
                        }
                      }
                    }
                  }
                }
              })
            }
          }
          featureArray = []
        } else {
          console.log('Sync: no full image to delete')
          return resolve({ success: true, data: {}, message: '' })
        }
      } catch (ex) {
        //TODO: Log service integration
        console.error('imageService/syncDeletedImages error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /**
   * Képobjektum lista lekérése
   * @param projectClientId
   * @param layerClientId
   * @param featureClientId
   */
  async getImageObjectList(projectClientId: string, layerClientId: string, featureClientId: string): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let photoList = []
        let photoListRes = await this.imageLocalService.getPhotoList(projectClientId, layerClientId, featureClientId)
        if (photoListRes.success) {
          let photoListArray = photoListRes.data.photoList
          for (let i = 0; i < photoListArray.length; i++) {
            const urlLength = photoListArray[i].nativeURL.length - photoListArray[i].name.length
            const path = photoListArray[i].nativeURL
            let photoNewPath = path.slice(0, urlLength)
            let photoRes = await this.imageLocalService.readFileAsText(photoNewPath, photoListArray[i].name)
            if (photoRes.success) {
              photoList.push(photoRes.data.object)
            }
          }
          return resolve({ success: true, data: { photoList: photoList }, message: '' })
        } else {
          return resolve({ success: false, data: { photoList: [] }, message: photoListRes.message })
        }
      } catch (ex) {
        //TODO: Log service integration
        console.error('imageService/getImageObjectList error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /**
   * Azok a képek törlése kliens DB-ből és fájlrendszerből, amelyek uuid törölték a cloud-ból.
   * @param projectClientId
   * @param layerClientId
   * @param projectUuid
   * @param layerUuid
   */
  async syncDeletedImagesClient(projectClientId: any, layerClientId: any, projectUuid: any, layerUuid: any): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let numFor = 0
        let imageArray: Array<any> = []
        let imageList = await this.imageLocalDbService.getImageList(layerClientId, projectClientId)
        if (!imageList.success) throw new Error('Cannot get list image local db: ' + imageList.message)
        if (imageList.success && imageList.data.imageList.length == 0) return resolve({ success: true, data: {}, message: 'Empty image list' })
        for (let i = 0; i < imageList.data.imageList.length; i++) {
          imageArray.push({ featureClientId: imageList.data.imageList[i].featureClientId, clientId: imageList.data.imageList[i].clientId, uuid: imageList.data.imageList[i].uuid })
        }

        let featureArray: Array<any> = []
        let featureUuidArray: Array<any> = []
        let featureList = await this.featureLocalService.getAllFeatureList(layerClientId, projectClientId)
        if (!featureList.success) throw new Error('Cannot get list none image local db: ' + featureList.message)
        if (featureList.success && featureList.data.featureList.length == 0) return resolve({ success: true, data: {}, message: 'Empty feature list' })
        for (let i = 0; i < featureList.data.featureList.length; i++) {
          for (let j = 0; j < featureList.data.featureList[i].images.length; j++) {
            featureArray.push({ uuid: featureList.data.featureList[i].images[j].uuid, geometryId: featureList.data.featureList[i].geoJsonFeature.properties.geometryId })
            featureUuidArray.push(featureList.data.featureList[i].images[j].uuid)
          }
        }
        //console.log('syncDeletedImagesClient/imageArray', imageArray)
        //console.log('syncDeletedImagesClient/featureArray', featureArray)
        imageArray.forEach(imageElement => {
          if (!this.checkAvailability(featureUuidArray, imageElement.uuid)) {
            featureArray.forEach(async featureElement => {
              if (featureElement.uuid !== imageElement.uuid) {
                let imageDbRes = await this.imageLocalDbService.isClientIdExists(imageElement.clientId)
                let imageLocRes = await this.imageLocalService.isExistImage(projectClientId, layerClientId, featureElement.geometryId, imageElement.clientId)
                if (imageDbRes && imageLocRes) {
                  numFor++
                  let deleteImageDbRes = await this.imageLocalDbService.deleteImage(imageElement.clientId)
                  if (!deleteImageDbRes.success) return resolve({ success: false, data: {}, message: 'deleteImageDbRes: ' + deleteImageDbRes.message })
                  let deleteImageLocalRes = await this.imageLocalService.removePhoto(projectClientId, layerClientId, imageElement.featureClientId, imageElement.clientId)
                  if (!deleteImageLocalRes.success) return resolve({ success: false, data: {}, message: 'deleteImageLocalRes: ' + deleteImageLocalRes.message })
                }
              }
            })
          }
        })
        imageArray = []
        featureArray = []
        featureUuidArray = []
        console.log('Sync: remove ' + numFor + ' image for local')
        return resolve({ success: true, data: {}, message: '' })
      } catch (ex) {
        //TODO: Log service integration
        console.error('imageService/syncDeletedImagesClient error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /**
   * Azok a képek letöltése cloud-ból, amelyeknek uuid-je nincs a kliensen
   * @param projectClientId
   * @param layerClientId
   * @param projectUuid
   * @param layerUuid
   */
  async syncDownloadImagesCloud(projectClientId: any, layerClientId: any, projectUuid: any, layerUuid: any): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {

        let imgAndGeomList: Array<any> = []
        let featureListRes = await this.featureLocalService.getAllFeatureList(layerClientId, projectClientId)

        if (!featureListRes.success) throw new Error('Cannot get list none image local db: ' + featureListRes.message)

        let featureList = featureListRes.data.featureList
        for (let i = 0; i < featureList.length; i++) {
          for (let j = 0; j < featureList[i].images.length; j++) {
            if(featureList[i].images[j].uuid.length > 0 ) imgAndGeomList.push({ imgUuid: featureList[i].images[j].uuid, featureClientId: featureList[i].clientId, geometryId: featureList[i].geoJsonFeature.properties.geometryId })
          }
        }

        let localImgUuidList : any = await this.imageLocalDbService.getLayersImgUuidList(layerClientId, projectClientId)
        if (!featureListRes.success) throw new Error('Cannot get local image uuid list: ' + featureListRes.message)

        localImgUuidList = localImgUuidList.data.imgUuidList

        let imgsToDownload : Array<any> = []

        for(let i = 0; i < imgAndGeomList.length; i++)
        {
          if(localImgUuidList.indexOf(imgAndGeomList[i].imgUuid) < 0) imgsToDownload.push(imgAndGeomList[i])
        }
        console.log('imgs to download:', imgsToDownload)

        for(let i = 0; i < imgsToDownload.length; i++)
        {
          let downloadImageRes = await this.imageCloudService.getImage(projectUuid, layerUuid, imgsToDownload[i].geometryId, imgsToDownload[i].imgUuid)
          console.log('img download res: ', downloadImageRes)
          if (!downloadImageRes.success) return resolve({ success: false, data: {}, message: downloadImageRes.message })

          let createImageDbRes = await this.imageLocalDbService.createImage(downloadImageRes.data.image.clientId, downloadImageRes.data.image.uuid, 'none', projectClientId, layerClientId, imgsToDownload[i].geometryId, this.user.getId())
          console.log('img db save res: ', createImageDbRes)
          if (!createImageDbRes.success) return resolve({ success: false, data: {}, message: createImageDbRes.message })

          let createImageLocalRes = await this.imageLocalService.addPhoto(projectClientId, layerClientId, imgsToDownload[i].featureClientId, downloadImageRes.data.image.fileName, downloadImageRes.data.image.clientId, downloadImageRes.data.image.src)
          console.log('img file save res: ', createImageDbRes)
          if (!createImageLocalRes.success) return resolve({ success: false, data: {}, message: createImageLocalRes.message })

        }

        return resolve({ success: true, data: {}, message: '' })

        /*  for (let i = 0; i < featureUuidArray.length; i++) {
            let getImageUuid = await this.imageLocalDbService.getUuid(layerClientId, projectClientId, featureUuidArray[i].uuid)
            if (!getImageUuid.success) throw new Error('Cannot get image uuid local db: ' + getImageUuid.message)
            if (getImageUuid.success == true && getImageUuid.data.uuid != featureUuidArray[i].uuid) {
              if (featureUuidArray[i].uuid != '') {
                let downloadImageRes = await this.imageCloudService.getImage(projectUuid, layerUuid, featureUuidArray[i].geometryId, featureUuidArray[i].uuid)
                if (!downloadImageRes.success) return resolve({ success: false, data: {}, message: downloadImageRes.message })
                if (typeof downloadImageRes.data.image.uuid != 'undefined' && await this.imageLocalDbService.isUuidExists(downloadImageRes.data.image.clientId) != true &&
                  await this.imageLocalService.isExistImage(projectClientId, layerClientId, featureUuidArray[i].geometryId, downloadImageRes.data.image.clientId) != true) {
                  numFor++
                  let imageClientId = downloadImageRes.data.image.clientId
                  let createImageDbRes = await this.imageLocalDbService.createImage(imageClientId, downloadImageRes.data.image.uuid, 'none', projectClientId, layerClientId, featureUuidArray[i].geometryId, this.user.getId())
                  console.log('Downloaded img db creation res: ', createImageDbRes )
                  if (!createImageDbRes.success) return resolve({ success: false, data: {}, message: createImageDbRes.message })
                  if (createImageDbRes.success) {
                    let createImageLocalRes = await this.imageLocalService.addPhoto(projectClientId, layerClientId, featureUuidArray[i].geometryId, downloadImageRes.data.image.fileName, imageClientId, downloadImageRes.data.image.src)
                    console.log('projectClientId: ',projectClientId)
                    console.log('layerClientId: ',layerClientId)
                    console.log('downloadImageRes.data.image.fileName: ',downloadImageRes.data.image.fileName)
                    console.log('featureUuidArray[i].geometryId: ',featureUuidArray[i].geometryId)
                    console.log('imageClientId: ',imageClientId)
                    console.log(' downloadImageRes.data.image.src: ', downloadImageRes.data.image.src)
                    console.log('Downloaded img file creation res: ', createImageLocalRes )
                    if (!createImageLocalRes.success) return resolve({ success: false, data: {}, message: createImageLocalRes.message })
                  }
                }
              }
            }
          }
          featureUuidArray = []
          console.log('Sync: create ' + numFor + ' image')
          //console.log('Image list layer system', await this.imageLocalService.getPhotoListLayer(projectClientId, layerClientId))
          //console.log('Image list image table', await this.imageLocalDbService.getImageList(layerClientId, projectClientId))

        } else {
          console.log('Sync: no pictures to download')
          return resolve({ success: true, data: {}, message: '' })
        }*/
      } catch (ex) {
        //TODO: Log service integration
        console.error('imageService/syncDownloadImagesCloud error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  checkAvailability(arr, val) {
    return arr.some(arrVal => val == arrVal)
  }
}
