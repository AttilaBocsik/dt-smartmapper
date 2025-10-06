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
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service'

import { testGeoJson } from './test-geojson'

import * as uuid from 'uuid/v1'
import { User } from '../../../classes/user.class';

interface TestResult { success:boolean, message:string}
@Injectable()
export class FeatureServiceTest {


  constructor(private project: Project,
    private projectCloudService:ProjectCloudService,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private layerCloudService:LayerCloudService,
    private layerLocalService:LayerLocalService,
    private featureCloudService:FeatureCloudService,
    private featureLocalService:FeatureLocalService,
    private featureService:FeatureService,
    private user:User,
    private attributeSchemaLocalService:AttributeSchemaLocalService)
  {


  }
  getTests() : Array<Function>
  {
    let testLayer :any = {
      name: uuid(),
      srs: 'EPSG:4326',
      featureType:'Polygon',
      attributeSchemaUuid:'7320d6ea-81da-11e8-adc0-fa7ae01bbebc'
    }

    let testProject : any = { name : uuid() }
    let testAttributeSchemaList : Array<any> = []

    let featureList : any = []

    let testFeature : any = { uuid: uuid(), clientId: uuid()}
    return [

      //Új projekt létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectLocalService.saveUnexisting(uuid())
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          let getListResult = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
          if(!getListResult.success) return resolve( {success:false, message:'    ...should get list from local DB: fail, '+ JSON.stringify(testResult)})
          if(typeof getListResult.data.attributeSchemaList != 'object') return resolve( {success:false, message:'    ...should get list from local DB: fail, response attributeSchemaList not an obj. '})
          for (let i = 0; i < getListResult.data.attributeSchemaList.length; i++) {
            testAttributeSchemaList.push(getListResult.data.attributeSchemaList[i])
          }

          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchemaList[0].uuid)
          if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, cannot read attrschema!'})

          testResult = await this.layerLocalService.saveUnexisting(testLayer.name, testLayer.featureType, testLayer.srs, testProject.clientId, getAttrSchemaRes.data.attributeSchema)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, '+ JSON.stringify(testResult)})
          testLayer =  testResult.data.layer

          testResult = await this.projectService.sync(this.project.uuid, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get layer from local: fail, '+ JSON.stringify(testResult)})
          if(this.project.syncStatus != 'synced') return resolve( {success:false, message:'    ...should sync local project: fail, project syncStatus error: '+this.project.syncStatus})

          testResult = await this.layerLocalService.getFromDb(testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get layer from local: fail, '+ JSON.stringify(testResult)})
          testLayer = testResult.data.layer

          return resolve( {success:true, message:'    ...should save new project & layer cloud and local: pass'})
        })
      },

      //Új feature geojson létrehozás cloud-ban
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.featureCloudService.syncUnexisting(this.project.uuid, testLayer.uuid, testGeoJson)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save geojson to cloud: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should save layer to cloud: pass'})
        })
      },

      //Feature stream
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.featureService.startAndHandleFeatureStream(this.project.uuid, testLayer.uuid, this.project.clientId, testLayer.clientId )
          if(!testResult.success) return resolve( {success:false, message:'    ...should handle feature stream: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should handle feature stream: pass'})
        })
      },

      //Feature lista lekérése réteghez
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getFeatureList(testLayer.clientId, this.project.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get feature list: fail'})
          if(testResult.data.featureList.length < 1)  return resolve( {success:false, message:'    ...should get feature list: fail, ftlist length error'+ JSON.stringify(testResult.data.featureList)})
          featureList = testResult.data.featureList
          return resolve( {success:true, message:'    ...should get feature list: pass'})
        })
      },

      //SyncAction módosítása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.setSyncAction(featureList[0].properties.clientId, testLayer.clientId, testProject.clientId, 'delete')
          if(!testResult.success)  return resolve( {success:false, message:'    ...should set feature syncaction1: fail'})
          testResult  = await this.featureLocalService.setSyncAction(featureList[1].properties.clientId, testLayer.clientId, testProject.clientId, 'modify')
          if(!testResult.success)  return resolve( {success:false, message:'    ...should set feature syncaction2: fail'})
          return resolve( {success:true, message:'    ...should set feature syncaction: pass'})
        })
      },

      //Új feature létrehozása a szinkron kedvéért
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          for(let i = 0; i< 11; i++)
          {
            let testResult  = await this.featureLocalService.saveUnexisting(testProject.clientId, testLayer.clientId, testGeoJson.features[0])
            if(!testResult.success)  return resolve( {success:false, message:'    ...should save new feature: fail'})
            if(typeof testResult.data.feature != 'object') return resolve( {success:false, message:'     ...should save new feature: fail data.feature type error'})
            if(testResult.data.feature.projectClientId != testProject.clientId) return resolve( {success:false, message:'     ...should save new feature: projectClientId err:'+ testResult.data.feature.projectClientId +' != '+ testProject.clientId})
            if(testResult.data.feature.layerClientId != testLayer.clientId) return resolve( {success:false, message:'     ...should save new feature: layerClientId err:'+ testResult.data.feature.layerClientId +' != '+ testLayer.clientId})
            if(typeof testResult.data.feature.geoJsonFeature != 'object') return resolve( {success:false, message:'     ...should save new feature: fail data.feature.geoJsonFeature type error'})
            if(testResult.data.feature.geoJsonFeature.type.toLowerCase() != 'feature') return resolve( {success:false, message:'     ...should save new feature: testResult.data.feature.geoJsonFeature.type not feature'})
            if(typeof testResult.data.feature.geoJsonFeature.geometry != 'object') return resolve( {success:false, message:'     ...should save new feature: geojson geometry not found'})
            if(typeof testResult.data.feature.geoJsonFeature.geometry.coordinates != 'object') return resolve( {success:false, message:'     ...should save new feature: geojson geometry coordinates not found'})
            if(testResult.data.feature.geoJsonFeature.geometry.coordinates.length != testGeoJson.features[0].geometry.coordinates.length) return resolve( {success:false, message:'     ...should save new feature: geojson geometry coordinates length !='})
            testFeature = testResult.data.feature
          }
          return resolve( {success:true, message:'    ...should save new feature: pass'})
        })
      },

      //Feature lista szinkronizálása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureService.syncLayerFeatureList(testProject.clientId, testLayer.clientId, this.project.uuid, testLayer.uuid)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should sync feature list: fail'})
          return resolve( {success:true, message:'    ...should sync feature list: pass'})
        })
      },

      /*//Feature lista resync
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureService.syncLayerFeatureList(testProject.clientId, testLayer.clientId, this.project.uuid, testLayer.uuid)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should sync feature list: fail'})
          return resolve( {success:true, message:'    ...should sync feature list: pass'})
        })
      },*/

      //Teszt projekt cloud és lokális törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectService.del(this.project.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete project from cloud & local: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete project from cloud & local: pass'})
        })
      }
    ]
  }
}
