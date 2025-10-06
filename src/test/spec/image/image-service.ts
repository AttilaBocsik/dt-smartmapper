import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { Project } from '../../../classes/project.class'

import { LayerCloudService } from '../../../services/layer/layer-cloud.service'
import { LayerLocalService } from '../../../services/layer/layer-local.service'

import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectService } from '../../../services/project/project.service'

import { FeatureCloudService } from '../../../services/feature/feature-cloud.service'
import { FeatureLocalService } from '../../../services/feature/feature-local.service'
import { FeatureService } from '../../../services/feature/feature.service'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';

import { User } from '../../../classes/user.class';
import { testGeoJson, geoJsonToModify } from './test-geojson'

import { ImageCloudService } from '../../../services/image/image-cloud.service'
import { ImageLocalService } from '../../../services/image/image-local.service'
import { ImageService } from '../../../services/image/image.service'
import { ImageLocalDbService } from '../../../services/image/image-local-db.service'

import * as uuid from 'uuid/v1'
import { testObjectNew, testObject } from './test-imgs';
import { AsyncResponse } from '../../../models/async-response.model';
import { IFeature } from '../../../models/feature.model';
import { SQLiteResult } from '../../../models/sqlite-result.model';
import { SQLControllerService } from '../../../services/sql-controller.service';


interface TestResult { success: boolean, message: string }
@Injectable()
export class ImageServiceTest {


  constructor(private project: Project,
    private projectCloudService: ProjectCloudService,
    private projectLocalService: ProjectLocalService,
    private projectService: ProjectService,
    private layerCloudService: LayerCloudService,
    private layerLocalService: LayerLocalService,
    private featureCloudService: FeatureCloudService,
    private featureService: FeatureService, //JUST FOR TEST MODIFY&DEL!!
    private imageCloudService: ImageCloudService,
    private imageLocalService: ImageLocalService,
    private imageLocalDbService: ImageLocalDbService,
    private imageService: ImageService,
    private attributeSchemaLocalService: AttributeSchemaLocalService,
    private featureLocalService: FeatureLocalService,
    private sqlController: SQLControllerService,
    private user: User) {

  }

  getTests(): Array<Function> {

    let testLayer: any = {
      name: uuid(),
      srs: 'EPSG:4326',
      featureType: 'Polygon',
      attributeSchemaUuid: '7320d6ea-81da-11e8-adc0-fa7ae01bbebc'
    }

    let testProject: any = { name: uuid() }
    let ftArr: any = []
    let testAttributeSchemaList: Array<any> = []
    let testFeature: any = { uuid: uuid(), clientId: uuid() }
    let imgServerUuid = ''
    let imageClientId = uuid()
    let images: any = { clientId: '' }

    return [

      //Új projekt létrehozása
      async (): Promise<TestResult> => {
        return new Promise<TestResult>(async (resolve: Function) => {

          let testResult = await this.projectLocalService.saveUnexisting(uuid())
          if (!testResult.success) return resolve({ success: false, message: '    ...should save new project: fail, ' + JSON.stringify(testResult) })
          testProject = testResult.data.project

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should open local project: fail, ' + JSON.stringify(testResult) })

          let getListResult = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
          if (!getListResult.success) return resolve({ success: false, message: '    ...should get list from local DB: fail, ' + JSON.stringify(getListResult) })
          if (typeof getListResult.data.attributeSchemaList != 'object') return resolve({ success: false, message: '    ...should get list from local DB: fail, response attributeSchemaList not an obj. ' })
          for (let i = 0; i < getListResult.data.attributeSchemaList.length; i++) {
            testAttributeSchemaList.push(getListResult.data.attributeSchemaList[i])
          }

          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchemaList[0].uuid)
          if (!getAttrSchemaRes.success) return resolve({ success: false, message: '    ...should save new layer to local db: fail, cannot read attrschema!' })

          testResult = await this.layerLocalService.saveUnexisting(testLayer.name, testLayer.featureType, testLayer.srs, testProject.clientId, getAttrSchemaRes.data.attributeSchema)
          if (!testResult.success) return resolve({ success: false, message: '    ...should save new layer to local db: fail, ' + JSON.stringify(testResult) })
          testLayer = testResult.data.layer


          testResult = await this.projectService.sync(this.project.uuid, this.project.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should get layer from local: fail, ' + JSON.stringify(testResult) })
          if (this.project.syncStatus != 'synced') return resolve({ success: false, message: '    ...should sync local project: fail, project syncStatus error: ' + this.project.syncStatus })

          testResult = await this.layerLocalService.getFromDb(testLayer.clientId, this.project.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should get layer from local: fail, ' + JSON.stringify(testResult) })
          testLayer = testResult.data.layer

          testResult = await this.featureCloudService.syncUnexisting(this.project.uuid, testLayer.uuid, testGeoJson)
          if (!testResult.success) return resolve({ success: false, message: '    ...should save geojson to cloud: fail, ' + JSON.stringify(testResult) })

          testResult = await this.projectService.sync(this.project.uuid, this.project.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should get layer from local: fail, ' + JSON.stringify(testResult) })
          if (this.project.syncStatus != 'synced') return resolve({ success: false, message: '    ...should sync local project: fail, project syncStatus error: ' + this.project.syncStatus })

          testResult = await this.featureLocalService.getAllFeatureList(testLayer.clientId, this.project.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should test ft list: fail, ' + JSON.stringify(testResult) })

          testFeature = testResult.data.featureList[0]
          /*
          testResult = await this.imageCloudService.create(this.project.uuid, testLayer.uuid, testFeature.geoJsonFeature.properties.geometryId, {foo:'bar'})
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new photo: fail, '+ JSON.stringify(testResult)})
          imgServerUuid = testResult.data.image.uuid
          */
          testResult = await this.projectService.sync(this.project.uuid, this.project.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should get layer from local: fail, ' + JSON.stringify(testResult) })
          if (this.project.syncStatus != 'synced') return resolve({ success: false, message: '    ...should sync local project: fail, project syncStatus error: ' + this.project.syncStatus })
          return resolve({ success: true, message: '    ...should save new project & layer cloud and local: pass' })
        })
      },

      //Teszt kép készítése lokálba
      async (): Promise<TestResult> => {
        return new Promise<TestResult>(async (resolve: Function) => {
          let reqRes = await this.imageLocalService.addPhoto(this.project.clientId, testLayer.clientId, testFeature.clientId, imageClientId, imageClientId, testObjectNew.base64Image)
          if (!reqRes.success) return resolve({ success: false, message: '    ...should image saved from local file system: fail, ' })
          let saveToDbRes = await this.featureLocalService.addLocalImage(testFeature.clientId, testLayer.clientId, this.project.clientId, imageClientId)
          if (!saveToDbRes.success) return resolve({ success: false, message: '    ...should image saved from local feature db: fail, ' + JSON.stringify(saveToDbRes) })
          let reqResDB = await this.imageLocalDbService.createImage(imageClientId, '', 'new', this.project.clientId, testLayer.clientId, testFeature.clientId, this.user.getId())
          if (!reqResDB.success) return resolve({ success: false, message: '    ...should image add from image local db : fail, ' + JSON.stringify(reqResDB) })
          console.log('imageToSave', reqResDB.data.imageToSave)
          return resolve({ success: true, message: '    ...should image saved from local: pass' })
        })
      },

      /*Teszt image kép feltöltése cloud-ba, majd lokálisan uuid beírása és syncAction át írása none-ra
      async (): Promise<TestResult> => {
        return new Promise<TestResult>(async (resolve: Function) => {
          let testSyncNewimagesRes = await this.imageService.syncNewImages(this.project.clientId, testLayer.clientId, this.project.uuid, testLayer.uuid)
          if (!testSyncNewimagesRes) return resolve({ success: false, message: '    ...should sync New Image Upload Cloud: fail, ' + JSON.stringify(testSyncNewimagesRes) })

          let testNewImageGetImageListRes = await this.imageLocalDbService.getImageList(testLayer.clientId, this.project.clientId)
          if (!testNewImageGetImageListRes.success) return resolve({ success: false, message: '    ...should get image list for images db: fail, ' + JSON.stringify(testNewImageGetImageListRes) })
          if (typeof testNewImageGetImageListRes.data.imageList.length == 'undefined') return resolve({ success: false, message: '    ...should get image list: fail, imagelist legth undefined' })
          if (typeof testNewImageGetImageListRes.data.imageList.length != 'undefined') {
            if (testNewImageGetImageListRes.data.imageList.length < 1) return resolve({ success: false, message: '    ...should get image list: fail, imagelist legth error' + JSON.stringify(testNewImageGetImageListRes.data.featureList) })

            let testImageGetSyncAction = await this.imageLocalDbService.getImageListBySyncAction(testLayer.clientId, this.project.clientId, 'none')
            if (!testImageGetSyncAction.success) return resolve({ success: false, message: '    ...should get none syncAction image list: fail, ' + JSON.stringify(testImageGetSyncAction) })
            if (testImageGetSyncAction.data.imageList.length < 1) return resolve({ success: false, message: '    ...should get none syncAction image list: fail, imagelist legth error' + JSON.stringify(testImageGetSyncAction) })
            for (let i = 0; i < testNewImageGetImageListRes.data.imageList.length; i++) {
              let testImageGetUuid = await this.imageLocalDbService.getUuid(testLayer.clientId, this.project.clientId, testNewImageGetImageListRes.data.imageList[i].uuid)
              if (!testImageGetUuid.success) return resolve({ success: false, message: '    ...should get uuid image list: fail, ' + JSON.stringify(testImageGetUuid) })
              if (testImageGetUuid.data.imageList.length < 1) return resolve({ success: false, message: '    ...should get uuid image list: fail, imagelist legth error' + JSON.stringify(testImageGetUuid) })
            }
          }

          return resolve({ success: true, message: '    ...should create test image object local: pass' })
        })
      },

      //Teszt image kép törlése cloud-ból majd lokális adatbázisból és fájlrendszerből.
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testSetImageSyncActionRes = await this.imageLocalDbService.setSyncAction(testObjectNew.clientId, testLayer.clientId, this.project.clientId, 'delete')
          if (!testSetImageSyncActionRes.success) return resolve( {success:false, message:'    ...should set delete syncAction image: fail, '+ JSON.stringify(testSetImageSyncActionRes)})

          let testDeletImageLocalRes = await this.imageService.syncDeletedImages(this.project.clientId,testLayer.clientId, this.project.uuid,testLayer.uuid)
          if(!testDeletImageLocalRes.success) return resolve( {success:false, message:'    ...should delete test image object cloud and local db and local file system: fail, '+ JSON.stringify(testDeletImageLocalRes)})
          
          let testImageGetSyncAction = await this.imageLocalDbService.getImageListBySyncAction(testLayer.clientId,this.project.clientId, 'delete')
          if (!testImageGetSyncAction.success) return resolve( {success:false, message:'    ...should get delete syncAction image list: fail, '+ JSON.stringify(testImageGetSyncAction)})
          if (testImageGetSyncAction.data.imageList.length != 0) return resolve( {success:false, message:'    ...should get delete syncAction image list: fail, imagelist legth error'+ JSON.stringify(testImageGetSyncAction)})
          
          let testImageListlocalRes = await this.imageLocalService.getPhotoList(this.project.clientId, testLayer.clientId, testFeature.clientId)
          if (!testImageListlocalRes.success) return resolve( {success:false, message:'    ...should get image list local system: fail, '+ JSON.stringify(testImageListlocalRes)})
          if (testImageListlocalRes.data.photoList.length < 1) return resolve( {success:false, message:'    ...should get image list local system: fail, photoListlist legth error'+ JSON.stringify(testImageListlocalRes)})
          return resolve( {success:true, message:'    ...should create test image object local: pass'})
        })
      },*/

      //Teszt kép törlése lokálból
      async (): Promise<TestResult> => {
        return new Promise<TestResult>(async (resolve: Function) => {
          let imageDeleteToDbRes = await this.featureLocalService.deleteLocalImage(testFeature.clientId, testLayer.clientId, this.project.clientId, imageClientId)
          if (!imageDeleteToDbRes.success) return resolve({ success: false, message: '    ...should delete image from local feature db: fail, ' + JSON.stringify(imageDeleteToDbRes) })
          let delLocDbRes = await this.imageLocalDbService.deleteImage(imageClientId)
          if (!delLocDbRes.success) return resolve({ success: false, message: '    ...should delete image from local image db: fail, ' + JSON.stringify(delLocDbRes) })
          let delLocRes = await this.imageLocalService.removePhoto(this.project.clientId, testLayer.clientId, testFeature.clientId, imageClientId)
          if (!delLocRes.success) return resolve({ success: false, message: '    ...should delete image from local file: fail, ' + JSON.stringify(delLocDbRes) })
          return resolve({ success: true, message: '    ...should delete image from local: pass' })
        })
      },

      //Teszt projekt cloud és lokális törlés
      async (): Promise<TestResult> => {
        return new Promise<TestResult>(async (resolve: Function) => {
          let testResult = await this.projectService.del(this.project.uuid, testProject.clientId)
          if (!testResult.success) return resolve({ success: false, message: '    ...should delete project from cloud & local: fail, ' + JSON.stringify(testResult) })
          return resolve({ success: true, message: '    ...should delete project from cloud & local: pass' })
        })
      }
    ]
  }
}
