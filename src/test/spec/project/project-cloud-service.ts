import { Injectable } from '@angular/core';
import { Project } from '../../../classes/project.class'
import { ProjectList } from '../../../classes/project-list.class'
import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import * as uuid from 'uuid/v1'

interface TestResult { success:boolean, message:string}
@Injectable()
export class ProjectCloudServiceTest {


  constructor(private project: Project,
    private projectCloudService:ProjectCloudService,
    private projectList: ProjectList)
  {

  }

  getTests() : Array<Function>
  {
    let projectName = uuid()
    let testProject :any = {}

    return [
      //Új projekt létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectCloudService.syncUnexisting(projectName, new Date().toISOString())
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project
          return resolve( {success:true, message:'    ...should save new project: pass'})
        })
      },

      //Foglalt név
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.syncUnexisting(projectName, new Date().toISOString())
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save new project with existing name: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not save project with existing name: pass'})
        })
      },

      //Név módosítása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          projectName = uuid()
          let testResult = await this.projectCloudService.setNameInCloud(testProject.uuid, projectName)
          if(!testResult.success) return resolve( {success:false, message:'    ...should rename project: fail, '+ JSON.stringify(testResult)})
          testProject.name = projectName
          return resolve( {success:true, message:'    ...should rename project: pass'})
        })
      },

      //Név módosítása foglalt névvel
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.setNameInCloud(testProject.uuid, projectName)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not rename project with taken name: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not rename project with taken name: pass'})
        })
      },

      //Név módosítása nem létező projektnél
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.setNameInCloud(uuid(), uuid())
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not rename unexisting project: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not rename project: pass'})
        })
      },

      //Létező projekt lekérdezése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.getFromCloud(testProject.uuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project
          return resolve( {success:true, message:'    ...should get project: pass'})
        })
      },

      //Nem létező projekt lekérdezése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.getFromCloud(uuid())
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not get unexisting project: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not get unexisting project: pass'})
        })
      },

      //Létező projekt törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.deleteFromCloud(testProject.uuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete project: fail, '+ JSON.stringify(testResult)})
          testProject = testResult.data.project
          return resolve( {success:true, message:'    ...should delete project: pass'})
        })
      },

      //Nem létező projekt törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectCloudService.deleteFromCloud(uuid())
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not delete unexisting project: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not delete unexisting project: pass'})
        })
      }
    ]
  }
}
