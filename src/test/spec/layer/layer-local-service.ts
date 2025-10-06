import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { Project } from '../../../classes/project.class'
import { LayerLocalService } from '../../../services/layer/layer-local.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectList } from '../../../classes/project-list.class'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';
import { AttributeSchemaLocalServiceTest } from '../attributeSchema/attributeSchema-local-service'

import * as uuid from 'uuid/v1'
import { User } from '../../../classes/user.class';



interface TestResult { success:boolean, message:string}
@Injectable()
export class LayerLocalServiceTest {


  constructor(private project: Project,
    private layerLocalService:LayerLocalService,
    private projectLocalService:ProjectLocalService,
    private attributeSchemaLocalServiceTest: AttributeSchemaLocalServiceTest,
    private projectList: ProjectList,
    private attributeSchemaLocalService:AttributeSchemaLocalService,
    private user: User)
  {

  }

  getTests() : Array<Function>
  {
    let layerName = uuid()
    let testLayer :any = { name:uuid(), srs:"EPSG:4326", featureType:'Polygon' }
    let testProject :any = { name:uuid()}
    let testAttributeSchemaList : Array<any> = []

    return [

      //Új projekt létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.saveUnexisting(testProject.name)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.project.name != testProject.name) return resolve( {success:false, message:'    ...should save new project: fail, project name error: '+testProject.name+' != '+ testResult.data.project.name})
          testProject = testResult.data.project
          return resolve( {success:true, message:'    ...should save new project: pass'})
        })
      },

      //Új réteg létrehozása localdb-ben
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          //console.log(await this.attributeSchemaLocalService.saveUnexistingToDb(testAttributeSchema.createdAt, testAttributeSchema.lastModified, testAttributeSchema.owner, testAttributeSchema.name, testAttributeSchema.uuid, testAttributeSchema.fields ))
          //let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchema.uuid)
          //if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, cannot read attrschema!'})
          //console.log(await this.attributeSchemaLocalService.deleteFromDb(testAttributeSchema.uuid))

          let getListResult = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
          if(!getListResult.success) return resolve( {success:false, message:'    ...should get list from local DB: fail, '+ JSON.stringify(getListResult)})
          if(typeof getListResult.data.attributeSchemaList != 'object') return resolve( {success:false, message:'    ...should get list from local DB: fail, response attributeSchemaList not an obj. '})
          for (let i = 0; i < getListResult.data.attributeSchemaList.length; i++) {
            testAttributeSchemaList.push(getListResult.data.attributeSchemaList[i])     
          }

          let testResult = await this.layerLocalService.saveUnexisting(testLayer.name, testLayer.featureType, testLayer.srs, testProject.clientId, testAttributeSchemaList[0])
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.layer.name != testLayer.name) return resolve( {success:false, message:'    ...should save new layer to local db: fail, layer error: '+testLayer.name+' != '+ testResult.data.layer.name})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should save new layer to local db: pass'})
        })
      },

      //Új réteg létrehozása localdb-ben, nem létező projekt
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          //console.log(await this.attributeSchemaLocalService.saveUnexistingToDb(testAttributeSchema.createdAt, testAttributeSchema.lastModified, testAttributeSchema.owner, testAttributeSchema.name, testAttributeSchema.uuid, testAttributeSchema.fields ))
          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchemaList[0].uuid)
          if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should not save with unexisting project: fail, cannot read attrschema!'})
          //console.log(await this.attributeSchemaLocalService.deleteFromDb(testAttributeSchema.uuid))
          let testResult = await this.layerLocalService.saveUnexisting(uuid(), testLayer.featureType, testLayer.srs, uuid(), getAttrSchemaRes.data.attributeSchema)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save with unexisting project: fail'})
          return resolve( {success:true, message:'    ...should not save with unexisting project: pass'})
        })
      },

      //Létező nevű réteg
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.saveUnexisting(testLayer.name, testLayer.featureType, testLayer.srs, testProject.clientId, this.attributeSchemaLocalService.getFromDbByUuid(''))
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save new layer with existing name: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not save new layer with existing name: pass'})
        })
      },

      //Létezik-e a réteg neve?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.isNameExists(testLayer.name, testProject.clientId)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing name: fail, name:'+testLayer.name})
          return resolve( {success:true, message:'    ...should find existing name: pass'})
        })
      },

      //Nem létező nevű réteg
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.isNameExists(uuid(), testProject.clientId)
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting name: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting name: pass'})
        })
      },

      //Létezik-e a layer clientId-je?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.isClientIdExists(testLayer.clientId, testProject.clientId)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing clientId: fail'})
          return resolve( {success:true, message:'    ...should find existing clientId: pass'})
        })
      },

      //Nem létező clientId
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.isClientIdExists(uuid(), testProject.clientId)
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting clientId: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting clientId: pass'})
        })
      },

      //Réteg lekérése localdb-ből
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.getFromDb(testLayer.clientId, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get existing layer from local: fail, '+JSON.stringify(testResult)})
          if(testResult.data.layer.name != testLayer.name) return resolve( {success:false, message:'    ...should get existing layer: fail, layer name error: '+testLayer.name+' != '+ testResult.data.layer.name})
          return resolve( {success:true, message:'    ...should get existing layer: pass'})
        })
      },

      //Létező réteg törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.deleteFromDb(testLayer.clientId, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing layer from local: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete existing layer from local: pass'})
        })
      },

      //Nem létező réteg lekérése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.getFromDb(testLayer.clientId, testProject.clientId)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not get unexisting layer: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not get unexisting layer: pass'})
        })
      },

      //Nem létező réteg törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.deleteFromDb(testLayer.clientId, testProject.clientId)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not delete unexisting layer: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not delete unexisting layer: pass'})
        })
      },

      //Projekt törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.deleteFromDb(testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing project from local: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete existing project from local: pass'})
        })
      },

    ]

  }
}
