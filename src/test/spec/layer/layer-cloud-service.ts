import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { Project } from '../../../classes/project.class'
import { LayerCloudService } from '../../../services/layer/layer-cloud.service'
import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectService } from '../../../services/project/project.service'

import * as uuid from 'uuid/v1'

interface TestResult { success:boolean, message:string}
@Injectable()
export class LayerCloudServiceTest {


  constructor(private project: Project,
    private projectCloudService:ProjectCloudService,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private layerCloudService:LayerCloudService)
  {

  }

  getTests() : Array<Function>
  {
    let layerName = uuid()
    let testLayer :any = {
      name: uuid(),
      srs: 'EPSG:4326',
      featureType:'Polygon',
      attributeSchemaUuid:'7320d6ea-81da-11e8-adc0-fa7ae01bbebc'
    }

    let testProject : any = { name : uuid()}
    return [

      //Új projekt létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectLocalService.saveUnexisting(uuid())
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          testResult = await this.projectService.sync(this.project.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.syncStatus != 'synced') return resolve( {success:false, message:'    ...should sync local project: fail, project syncStatus error: '+this.project.syncStatus})

          return resolve( {success:true, message:'    ...should save new project: pass'})
        })
      },

      //Új réteg létrehozása cloud-ban
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerCloudService.syncUnexisting(this.project.uuid, testLayer.name, testLayer.srs, testLayer.featureType, testLayer.attributeSchemaUuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save layer to cloud: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.layer.name != testLayer.name) return resolve( {success:false, message:'    ...should save layer to cloud:fail, layer name error: '+testLayer.name+' != '+ testResult.data.layer.name})
          if(typeof testResult.data.layer.uuid != 'string') return resolve( {success:false, message:'    ...should save layer to cloud:fail, layer uuid type error'})
          if(testResult.data.layer.srs != testLayer.srs) return resolve( {success:false, message:'    ...should save layer to cloud:fail, layer srs error: '+testLayer.srs+' != '+ testResult.data.layer.srs})
          if(testResult.data.layer.featureType != testLayer.featureType) return resolve( {success:false, message:'    ...should save layer to cloud:fail, layer featureType error: '+testLayer.featureType+' != '+ testResult.data.layer.featureType})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should save layer to cloud: pass'})
        })
      },

      //Foglalt név
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerCloudService.syncUnexisting(this.project.uuid, testLayer.name, testLayer.srs, testLayer.featureType, testLayer.attributeSchemaUuid)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save new layer with existing name: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not save layer with existing name: pass'})
        })
      },

      //Nem létező projekt
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerCloudService.syncUnexisting(uuid(), testLayer.name, testLayer.srs, testLayer.featureType, testLayer.attributeSchemaUuid)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save new layer with unexisting project uuid: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not save layer with unexisting project uuid: pass'})
        })
      },

      //Layer lista letöltése cloudból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerCloudService.getListFromCloud(this.project.uuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should list layers from cloud: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should list layers from cloud: pass'})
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
