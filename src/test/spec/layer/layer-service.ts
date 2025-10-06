import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { Project } from '../../../classes/project.class'
import { ProjectList } from '../../../classes/project-list.class'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { LayerLocalService } from '../../../services/layer/layer-local.service'
import { LayerCloudService } from '../../../services/layer/layer-cloud.service'
import { LayerService } from '../../../services/layer/layer.service'
import { ProjectService } from '../../../services/project/project.service'
import { User } from '../../../classes/user.class'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import * as uuid from 'uuid/v1'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';

interface TestResult { success:boolean, message:string}
@Injectable()
export class LayerServiceTest {


  constructor(private layer: Layer,
    private project: Project,
    private projectList:ProjectList,
    private projectLocalService:ProjectLocalService,
    private layerLocalService:LayerLocalService,
    private layerCloudService:LayerCloudService,
    private layerService:LayerService,
    private projectService:ProjectService,
    private user:User,
    private attributeSchemaLocalService:AttributeSchemaLocalService)
  {

  }

  getTests() : Array<Function>
  {
    let testLayer :any = { name : uuid(), srs: 'EPSG:4326', featureType:'Polygon'}
    let testProject : any ={ name : uuid()}
    let testAttributeSchemaList : Array<any> = []
    return [

      //Új projekt és attribútum létrehozása, megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          this.project.close()
          let testResult = await this.projectLocalService.saveUnexisting(testProject.name)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          testResult = await this.projectService.sync(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.syncStatus != 'synced') return resolve( {success:false, message:'    ...should sync local project: fail, project syncStatus error: '+this.project.syncStatus})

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
          if(testResult.data.layer.name != testLayer.name) return resolve( {success:false, message:'    ...should save new layer to local db: fail, layer error: '+testLayer.name+' != '+ testResult.data.layer.name})
          testLayer = testResult.data.layer

          testResult = await this.project.close()
          if(!testResult.success) return resolve( {success:false, message:'    ...should close local project: fail, '+ JSON.stringify(testResult)})

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          return resolve( {success:true, message:'    ...should save new project and layer: pass'})
        })
      },

      // Réteg adatok betöltése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.loadData(testLayer.uuid, testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should load local layer: fail, '+ JSON.stringify(testResult)})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should load local layer: pass'})
        })
      },

      // Local réteg szinkronizálása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          console.log('test layer data: ', testLayer.uuid, testLayer.clientId, this.project)
          let testResult = await this.layerService.sync(testLayer.uuid, testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync local layer: fail, '+ JSON.stringify(testResult)})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should sync local layer: pass'})
        })
      },

      //Synced réteg adatainak betöltése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.loadData(testLayer.uuid, testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync synced layer: fail, '+ JSON.stringify(testResult)})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should sync synced layer: pass'})
        })
      },

      //Layer lista betöltés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.prepareLayerList()
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync synced layer: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should sync synced layer: pass'})
        })
      },

      //Szinkron + új local réteg létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchemaList[0].uuid)
          if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, cannot read attrschema!'})

          let testResult = await this.layerLocalService.saveUnexisting(uuid(), testLayer.featureType, testLayer.srs, testProject.clientId, getAttrSchemaRes.data.attributeSchema)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should save new local layer: pass'})
        })
      },

      //Layer lista betöltés local + synced layerrel
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.prepareLayerList()
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync synced layer: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should sync synced layer: pass'})
        })
      },

      // Synced réteg resync
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.sync(testLayer.uuid, testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync synced layer: fail, '+ JSON.stringify(testResult)})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should sync synced layer: pass'})
        })
      },

      //TODO: Névváltoztatás szinkronizálása
      //TODO: Cloud layer lementése

      //Layer teljes törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerService.del(testLayer.uuid, testLayer.clientId, this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should completely delete layer: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should completely delete layer: pass'})
        })
      },

      //Teszt projekt cloud és lokális törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectService.del(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete project from cloud & local: fail, '+ JSON.stringify(testResult)})

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should delete project from cloud & local: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) =>  project.clientId == this.project.clientId)
          if(filteredProjectList.length > 0) return resolve( {success:false, message:'    ...should delete project from cloud & local: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})

          return resolve( {success:true, message:'    ...should delete project from cloud & local: pass'})
        })
      }

    ]
  }
}
