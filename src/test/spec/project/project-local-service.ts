import { Injectable } from '@angular/core';
import { Project } from '../../../classes/project.class'
import { ProjectList } from '../../../classes/project-list.class'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectService } from '../../../services/project/project.service'
import * as uuid from 'uuid/v1'

interface TestResult { success:boolean, message:string}
@Injectable()
export class ProjectLocalServiceTest {


  constructor(private project: Project,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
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

          let testResult = await this.projectLocalService.saveUnexisting(projectName)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.project.name != projectName) return resolve( {success:false, message:'    ...should save new project: fail, project name error: '+projectName+' != '+ testResult.data.project.name})
          testProject = testResult.data.project

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should save new project: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) => project.clientId == testProject.clientId && project.name == projectName && project.syncStatus == 'local')
          if(filteredProjectList.length != 1) return resolve( {success:false, message:'    ...should save new project: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})

          return resolve( {success:true, message:'    ...should save new project: pass'})
        })
      },

      // Lokális projekt megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.name != projectName) return resolve( {success:false, message:'    ...should open local project: fail, project name error: '+this.project.name+' != '+ projectName})
          if(this.project.uuid != testProject.uuid) return resolve( {success:false, message:'    ...should open local project: fail, project uuid error: '+this.project.uuid+' != '+ projectName})
          if(this.project.clientId != testProject.clientId) return resolve( {success:false, message:'    ...should open local project: fail, project clientId error: '+this.project.clientId+' != '+ projectName})
          return resolve( {success:true, message:'    ...should open local project: pass'})
        })
      },

      //Létező nevű projekt mentése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.saveUnexisting(projectName)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not save new project with existing name: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not save new project with existing name: pass'})
        })
      },

      //Létezik-e a projekt neve?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.isNameExists(this.project.name)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing name: fail, name:'+this.project.name})
          return resolve( {success:true, message:'    ...should find existing name: pass'})
        })
      },

      //Nem létező nevű projekt
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.isNameExists(uuid())
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting name: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting name: pass'})
        })
      },

      //Létezik-e a projekt clientid-je?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.isClientIdExists(this.project.clientId)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing clientId: fail'})
          return resolve( {success:true, message:'    ...should find existing clientId: pass'})
        })
      },

      //Nem létező clientId
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.isClientIdExists(uuid())
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting clientId: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting clientId: pass'})
        })
      },

      //Projekt lekérése localdb-ből
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.getFromDb(this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get existing project from local: fail, '+JSON.stringify(testResult)})
          if(testResult.data.project.name != projectName) return resolve( {success:false, message:'    ...should get existing project: fail, project name error: '+this.project.name+' != '+ testResult.data.project.name})
          return resolve( {success:true, message:'    ...should get existing project: pass'})
        })
      },

      //Létező projekt törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.deleteFromDb(this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing project from local: fail, '+JSON.stringify(testResult)})

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should delete existing project from local: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) =>  project.name == projectName )
          if(filteredProjectList.length != 0) return resolve( {success:false, message:'    ...should delete existing project from local: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})

          return resolve( {success:true, message:'    ...should delete existing project from local: pass'})
        })
      },

      //Nem létező projekt lekérése localból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.getFromDb(this.project.clientId)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not get unexisting project: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not get unexisting project: pass'})
        })
      },

      //Lokálisan nem létező projekt törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.deleteFromDb(this.project.clientId)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not delete unexisting project: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not delete unexisting project: pass'})
        })
      }

    ]
  }
}
