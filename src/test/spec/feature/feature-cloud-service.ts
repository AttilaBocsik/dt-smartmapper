import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { Project } from '../../../classes/project.class'

import { LayerCloudService } from '../../../services/layer/layer-cloud.service'
import { LayerLocalService } from '../../../services/layer/layer-local.service'

import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectService } from '../../../services/project/project.service'

import { FeatureCloudService } from '../../../services/feature/feature-cloud.service'
import { FeatureService } from '../../../services/feature/feature.service'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';

import { User } from '../../../classes/user.class';
import { testGeoJson, geoJsonToModify } from './test-geojson'

import * as uuid from 'uuid/v1'



interface TestResult { success:boolean, message:string}
@Injectable()
export class FeatureCloudServiceTest {


  constructor(private project: Project,
    private projectCloudService:ProjectCloudService,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private layerCloudService:LayerCloudService,
    private layerLocalService:LayerLocalService,
    private featureCloudService:FeatureCloudService,
    private featureService:FeatureService, //JUST FOR TEST MODIFY&DEL!!
    private attributeSchemaLocalService:AttributeSchemaLocalService,
    private user:User )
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
    let ftArr : any = []
    let testAttributeSchemaList : Array<any> = []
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
          if(!getListResult.success) return resolve( {success:false, message:'    ...should get list from local DB: fail, '+ JSON.stringify(getListResult)})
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
          if(typeof testResult.data.geojson != 'object') return resolve( {success:false, message:'    ...should save geojson to cloud: fail, testResult.data.geojson type error'})
          if(typeof testResult.data.geojson.features != 'object') return resolve( {success:false, message:'    ...should save geojson to cloud: fail, testResult.data.geojson.features type error'})
          if(testResult.data.geojson.features.length != testGeoJson.features.length) return resolve( {success:false, message:'    ...should save geojson to cloud: fail, ft length error'})
          ftArr = testResult.data.geojson.features
          return resolve( {success:true, message:'    ...should save layer to cloud: pass'})
        })
      },

      //Feature módosítás cloud-ban
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          geoJsonToModify.features[0].properties.geometryId = ftArr[1].geometryId
          geoJsonToModify.features[0].properties.featureId = ftArr[1].featureId
          let testResult = await this.featureCloudService.modify(this.project.uuid, testLayer.uuid, geoJsonToModify)
          if(!testResult.success) return resolve( {success:false, message:'   ...should modify features in cloud: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should modify features in cloud: pass'})
        })
      },

      //Feature törlés cloud-ban TODO: 500 jön vissza, gis cloud nem találja a feature-öket
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let ftDelArr : Array<string> = []
          for(let i = 0; i < ftArr.length; i++) ftDelArr.push(ftArr[i].geometryId)
          let testResult = await this.featureCloudService.del(this.project.uuid, testLayer.uuid, ftDelArr)
          if(!testResult.success) return resolve( {success:false, message:'   ...should delete features from cloud: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete features from cloud: pass'})
        })
      },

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
