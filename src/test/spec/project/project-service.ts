import { Injectable } from '@angular/core';
import { Project } from '../../../classes/project.class'
import { ProjectList } from '../../../classes/project-list.class'
import { ProjectCloudService } from '../../../services/project/project-cloud.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { ProjectService } from '../../../services/project/project.service'
import * as uuid from 'uuid/v1'

interface TestResult { success:boolean, message:string}
@Injectable()
export class ProjectServiceTest {


  constructor(private project: Project,
    private projectCloudService:ProjectCloudService,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private projectList: ProjectList)
  {

  }

  getTests() : Array<Function>
  {
    let testProject :any = { name: uuid()}

    return [
      //Új projekt létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectLocalService.saveUnexisting(testProject.name)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.project.name != testProject.name) return resolve( {success:false, message:'    ...should save new project: fail, project name error: '+testResult.data.project.name+' != '+ testProject.name})
          testProject = testResult.data.project

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should save new project: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) => project.clientId == testProject.clientId && project.name == testProject.name && project.syncStatus == 'local')
          if(filteredProjectList.length != 1) return resolve( {success:false, message:'    ...should save new project: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})

          return resolve( {success:true, message:'    ...should save new project: pass'})
        })
      },

      // Lokális projekt megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.getName() != testProject.name) return resolve( {success:false, message:'    ...should open local project: fail, project name error: '+this.project.name+' != '+ testProject.name})
          if(this.project.uuid != testProject.uuid) return resolve( {success:false, message:'    ...should open local project: fail, project uuid error: '+this.project.uuid+' != '+ testProject.name})
          if(this.project.clientId != testProject.clientId) return resolve( {success:false, message:'    ...should open local project: fail, project clientId error: '+this.project.clientId+' != '+ testProject.name})
          return resolve( {success:true, message:'    ...should open local project: pass'})
        })
      },

      //Lokális projekt szinkronizálás
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectService.sync(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should sync local project: fail, '+ JSON.stringify(testResult)})
          if(this.project.syncStatus != 'synced') return resolve( {success:false, message:'    ...should sync local project: fail, project syncStatus error: '+this.project.syncStatus})
          if(this.project.getName() != testProject.name) return resolve( {success:false, message:'    ...should sync local project: fail, project name error: '+this.project.name+' != '+ testProject.name})
          if(this.project.uuid == testProject.uuid || this.project.uuid == '' ) return resolve( {success:false, message:'    ...should sync local project: fail, project uuid error: '+this.project.uuid+' != '+ testProject.name})
          if(this.project.clientId != testProject.clientId) return resolve( {success:false, message:'    ...should sync local project: fail, project clientId error: '+this.project.clientId+' != '+ testProject.name})

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should sync local project: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) => project.clientId == testProject.clientId && project.name == testProject.name && project.syncStatus == 'synced')
          if(filteredProjectList.length != 1) return resolve( {success:false, message:'    ...should sync local project: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})
          return resolve( {success:true, message:'    ...should sync local project: pass'})
        })
      },

      // Synced projekt megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let closeResult = await this.project.close()
          if(!closeResult.success) return resolve( {success:false, message:'    ...should open synced project: fail, close project error: '+closeResult.message})
          let testResult = await this.projectService.open(testProject.uuid, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open synced project: fail, '+ JSON.stringify(testResult)})
          if(this.project.getName() != testProject.name) return resolve( {success:false, message:'    ...should open synced project: fail, project name error: '+this.project.name+' != '+ testProject.name})
          if(this.project.uuid == '') return resolve( {success:false, message:'    ...should open synced project: fail, project uuid error: '+this.project.uuid+' != '+ testProject.name})
          if(this.project.clientId != testProject.clientId) return resolve( {success:false, message:'    ...should open synced project: fail, project clientId error: '+this.project.clientId+' != '+ testProject.name})
          return resolve( {success:true, message:'    ...should open synced project: pass'})
        })
      },

      //Létező projekt resync
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectService.sync(this.project.uuid, testProject.clientId)
          if(!testResult.success ) return resolve( {success:false, message:'    ...should sync existing project: fail, '+ JSON.stringify(testResult)})
          if(this.project.getName() != testProject.name) return resolve( {success:false, message:'    ...should sync existing project: fail, project name error: '+this.project.name+' != '+ testProject.name})
          if(this.project.uuid == testProject.uuid || this.project.uuid == '' ) return resolve( {success:false, message:'    ...should sync existing project: fail, project uuid error: '+this.project.uuid+' != '+ testProject.name})
          if(this.project.clientId != testProject.clientId) return resolve( {success:false, message:'    ...should sync existing project: fail, project clientId error: '+this.project.clientId+' != '+ testProject.name})
          return resolve( {success:true, message:'    ...should sync existing project: pass'})
        })
      },

      //Névváltoztatás szinkronizálása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let oldName = this.project.name
          this.project.name = uuid()
          let testResult = await this.projectService.sync(this.project.uuid, testProject.clientId)
          if(!testResult.success ) return resolve( {success:false, message:'    ...should change synced project name: fail, '+ JSON.stringify(testResult)})

          let getResult = await this.projectCloudService.getFromCloud(this.project.uuid)
          if(!getResult.success) return resolve( {success:false, message:'    ...should change synced project name: fail, cannot get project from cloud '+JSON.stringify(getResult)})

          if(getResult.data.project.name == oldName) return resolve( {success:false, message:'    ...should change synced project name: fail, name error: '+getResult.data.project.name +'!='+ this.project.name})
          return resolve( {success:true, message:'    ...should change synced project name: pass'})
        })
      },

      //Cloud projekt megnyitása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let projUuid = this.project.uuid
          let testResult = await this.projectLocalService.deleteFromDb(this.project.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open cloud project: fail, cannot delete from local'})

          let prepareProjectListRes = await this.projectService.prepareProjectList()
          if(!prepareProjectListRes.success) return resolve( {success:false, message:'    ...should open cloud project: fail, cannot prepare project list: '+ JSON.stringify(prepareProjectListRes)})

          let filteredProjectList = this.projectList.projectList.filter((project:any) =>  project.uuid == projUuid && project.syncStatus == 'cloud')
          if(filteredProjectList.length != 1) return resolve( {success:false, message:'    ...should open cloud project: fail, projectlistfilter error '+ JSON.stringify(filteredProjectList)})

          let closeResult = await this.project.close()
          if(!closeResult.success) return resolve( {success:false, message:'    ...should open cloud project: fail, close project error: '+closeResult.message})

          testResult = await this.projectService.open(filteredProjectList[0].uuid, filteredProjectList[0].clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should open cloud project: fail, '+ JSON.stringify(testResult)})

          if(this.project.uuid != filteredProjectList[0].uuid) return resolve( {success:false, message:'    ...should open cloud project: fail, project uuid error: '+filteredProjectList[0].uuid+' != '+ this.project.uuid})
          if(this.project.clientId != filteredProjectList[0].clientId) return resolve( {success:false, message:'    ...should open cloud project: fail, project clientId error: '+filteredProjectList[0].clientId+' != '+ testProject.name})

          return resolve( {success:true, message:'    ...should open cloud project: pass'})
        })
      },

      //Cloud és lokális törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {

          let testResult = await this.projectService.del(this.project.uuid, this.project.clientId)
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
