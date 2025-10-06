import { Injectable } from '@angular/core';
import { Layer } from '../../../classes/layer.class'
import { LayerList } from '../../../classes/layer-list.class'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import { Project } from '../../../classes/project.class'
import { ProjectList } from '../../../classes/project-list.class'
import { User } from '../../../classes/user.class'
import * as uuid from 'uuid/v1'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectService } from '../../../services/project/project.service'

interface TestResult { success:boolean, message:string}
@Injectable()
export class LayerListClassTest {


  constructor(private layer: Layer,
    private layerList:LayerList,
    private project: Project,
    private projectList:ProjectList,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private user:User,
    private attributeSchema:AttributeSchema)
  {

  }

  getTests() : Array<Function>
  {
    let testProject : any ={uuid:'', clientId:''}
    return [
      //Új projekt létrehozása, megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectLocalService.saveUnexisting(uuid())
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          testResult = await this.projectService.sync(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.syncStatus != 'synced') return resolve( {success:false, message:'    ...should sync local project: fail, project syncStatus error: '+this.project.syncStatus})

          await this.project.close()

          testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})

          return resolve( {success:true, message:'    ...should save new project: pass'})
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
