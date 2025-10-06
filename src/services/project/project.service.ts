//NG4 core imports
import { Injectable } from '@angular/core';

import { AsyncResponse }   from '../../models/async-response.model'
import { ProjectListItem } from '../../models/project-list-item.model'

import { ProjectCloudService } from './project-cloud.service'
import { ProjectLocalService } from './project-local.service'
import { LayerService }        from '../layer/layer.service'
import { AppManagerService }   from '../app-manager.service'

import { User }        from '../../classes/user.class';
import { Project }     from '../../classes/project.class';
import { LayerList }   from '../../classes/layer-list.class';
import { ProjectList } from '../../classes/project-list.class';

import * as uuid from 'uuid/v1'

@Injectable()
export class ProjectService {

  constructor(private projectCloudService:ProjectCloudService,
    private projectLocalService:ProjectLocalService,
    private layerService:LayerService,
    private appManagerService:AppManagerService,
    private project:Project,
    private projectList:ProjectList,
    private layerList: LayerList,
    private user: User){ }

  /**
  * A projektek megnyitását clientId alapján elvégző metódus. Betölti a local DB-ből a rendelkezésre álló infókat,
  * megfelelő internetkapcsolat esetén ellenőrzi a projekt állapotát a szerveren. Elkezdi a rétegek betöltését.
  */
  async open(uuid:string, clientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status1: '+clientId)
        let syncStatus = getSyncStatusRes.data.syncStatus

        if(syncStatus == 'local') if(! await this.projectLocalService.isClientIdExists(clientId)) throw new Error('Unknown clientId!  '+clientId)

        if(syncStatus == 'cloud' && this.appManagerService.isOnline)
        {
          let projectFromCloudRes = await this.projectCloudService.getFromCloud(uuid)
          if(!projectFromCloudRes.success) throw new Error('Cannot get project from cloud: '+uuid)

          if(await this.projectLocalService.isClientIdExists(clientId)) throw new Error('Known clientId, not cloud project!  '+clientId)

          let saveToLocalDbRes = await this.projectLocalService.saveCloudProjectToDb({
            name:projectFromCloudRes.data.project.name,
            uuid: projectFromCloudRes.data.project.uuid,
            clientId: clientId,
            lastModified: projectFromCloudRes.data.project.lastModified,
            createdAt: projectFromCloudRes.data.project.createdAt,
            owner: this.user.getId(),
            syncAction:'none'
          })
          if(!saveToLocalDbRes.success) throw new Error('Cannot save cloud project to local db: '+clientId)
        }

        if(! await this.projectLocalService.isClientIdExists(clientId)) throw new Error('Unknown clientId!  '+clientId)
        //  if(! await this.projectLocalService.isUuidExists(uuid)) throw new Error('Unknown uuid!  '+uuid)

        let projectFromDb = await this.projectLocalService.getFromDb(clientId)
        if(!projectFromDb.success) throw new Error('Unknown project id in the DB: '+clientId)

        getSyncStatusRes = await this.getSyncStatus(uuid, clientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status2: '+clientId)
        syncStatus = getSyncStatusRes.data.syncStatus

        let resProject : Project = new Project()
        this.project.name = projectFromDb.data.project.name
        this.project.uuid = projectFromDb.data.project.uuid
        this.project.lastModified = projectFromDb.data.project.lastModified
        this.project.createdAt = projectFromDb.data.project.createdAt
        this.project.clientDate = projectFromDb.data.project.clientDate
        this.project.owner = projectFromDb.data.project.owner
        this.project.syncAction = projectFromDb.data.project.syncAction
        this.project.clientId = clientId
        this.project.syncStatus = getSyncStatusRes.data.syncStatus

        let prepareLayerList = await this.layerService.prepareLayerList()
        if(!prepareLayerList.success) throw new Error('Cannot prepare layer list: '+ getSyncStatusRes.message)
        //console.log('Layer list:', this.layerList)
        return resolve({success:true, data:{project:resProject}, message:''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/open error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekt státuszát (csak lokálisan létezik, csak cloudban vagy itt és ott is létezik) megadó metódus.
  */
  async getSyncStatus(uuid:string, clientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(uuid == '') return resolve({success:true, data:{syncStatus:'local'}, message:''})
        if(clientId == '') return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (await this.projectLocalService.isUuidExists(uuid) && await this.projectLocalService.isClientIdExists(clientId)) return resolve({success:true, data:{syncStatus:'synced'}, message:''})
        if (!await this.projectLocalService.isUuidExists(uuid) && !await this.projectLocalService.isClientIdExists(clientId)) return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (uuid == '' && await this.projectLocalService.isClientIdExists(clientId)) return resolve({success:true, data:{syncStatus:'local'}, message:''})
        throw new Error('Project not found:'+ uuid + ' ' +  clientId)
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/getSyncStatus error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Projekt szinkronizálása
  */
  async sync( uuid:string, clientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.project.syncMessage = 'Sync project status...'
        if(!this.appManagerService.isOnline) throw new Error('No internet connection')
        if(clientId != this.project.clientId) throw new Error('Not opened project!')
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status: '+ getSyncStatusRes.message)

        if(getSyncStatusRes.data.syncStatus == 'local')
        {
          let syncUnexistingRes = await this.projectCloudService.syncUnexisting(this.project.name, clientId)
          if(!syncUnexistingRes.success) throw new Error('Cannot sync project!'+ syncUnexistingRes.message)

          let updateUuidRes = await this.projectLocalService.setUuid(clientId, syncUnexistingRes.data.project.uuid)
          if(!updateUuidRes.success) throw new Error('Cannot set cloud uuid'+ updateUuidRes.message)

          let openRes = await this.open(syncUnexistingRes.data.project.uuid,clientId)
          if(!openRes.success) throw new Error('Cannot open project!: '+ openRes.message)
        }

        if(getSyncStatusRes.data.syncStatus == 'synced')
        {
          let projectFromCloudRes = await this.projectCloudService.getFromCloud(uuid)
          if(!projectFromCloudRes.success) throw new Error('Cannot get project from cloud: '+uuid)

          if(this.project.name != projectFromCloudRes.data.project.name)
          {
            let setNameInCloudRes = await this.projectCloudService.setNameInCloud(uuid, this.project.name)
            if(!setNameInCloudRes.success)
            {
              if(setNameInCloudRes.message == 'takenProjectName')
              {
                return resolve({success: false, data: {}, message: 'takenProjectName'})
              } else {
                throw new Error('Cannot change project name in cloud:'+setNameInCloudRes.message)
              }
            }
          }

          let openRes = await this.open(uuid,clientId)
          if(!openRes.success) throw new Error('Cannot open project!: '+ openRes.message)
        }
        getSyncStatusRes = await this.getSyncStatus(this.project.uuid, clientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status: '+ getSyncStatusRes.message)

        for(let i = 0; i < this.layerList.layerList.length; i++)
        {
          this.project.syncMessage = 'Sync layer \''+ this.layerList.layerList[i].name+'\''
          let layerSyncRes = await this.layerService.sync( this.layerList.layerList[i].uuid,  this.layerList.layerList[i].clientId, this.project.clientId)
          if(!layerSyncRes.success) return resolve({success: false, data: {}, message:this.layerList.layerList[i].name })
        }
        this.project.syncStatus = getSyncStatusRes.data.syncStatus

        let prepareLayerList = await this.layerService.prepareLayerList()
        if(!prepareLayerList.success) throw new Error('Cannot prepare layer list: '+ getSyncStatusRes.message)
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/sync error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekt teljes törlését (cloud + local) elvégző metódus
  */
  async del(uuid:string, clientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status: '+ getSyncStatusRes.message)

        if(getSyncStatusRes.data.syncStatus == 'synced' || getSyncStatusRes.data.syncStatus == 'cloud')
        {
          for(let i = 0; i < this.layerList.layerList.length; i++) await this.layerService.del(this.layerList.layerList[i].uuid, this.layerList.layerList[i].clientId, this.project.clientId)

          if(this.appManagerService.isOnline)
          {
            let cloudDelRes = await this.projectCloudService.deleteFromCloud(uuid)
            if(!cloudDelRes.success) throw new Error('Cannot delete from cloud: '+cloudDelRes.message)
          }
        }

        let localDelRes = await this.projectLocalService.deleteFromDb(clientId)
        if(!localDelRes.success) throw new Error('Cannot delete from local: '+localDelRes.message)

        this.project.close()
        return resolve({success:true, data:{}, message:''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/delete error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Projektlista előkészítése a megjelenítés számára. Projekt alap adatainak betöltése a lokális adatbázisból
  * és a cloud-ból. Csak cloud projektekhez clientId generálása.
  */
  async prepareProjectList()
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try{
        let projectList : any = []

        //Projektek kinyerése az adatbázisból
        let dbProjectList = await this.projectLocalService.getListFromLocalDb()
        if(!dbProjectList.success) throw new Error('Cannot query projects from local db!')

        if(this.appManagerService.isOnline)
        {
          //Projektek kinyerése cloud-ból
          let cloudProjectList = await this.projectCloudService.getListFromCloud()
          if(!cloudProjectList.success) throw new Error('Cannot query projects from cloud!')

          for(let i = 0; i < dbProjectList.data.projectList.length; i++) {
            //Ha a db-ben lévő UUID nincs benne a cloudból érkező listában, akkor a projektet a cloud-ból törölték.
            let filteredCloudProjects = cloudProjectList.data.projectList.filter((project:any) => project.uuid == dbProjectList.data.projectList[i].uuid)
            if(filteredCloudProjects.length == 0) {
              //A régebben létező, de már nem érvényes cloud uuid-t nullázni kell, így a projekt local lesz, be lehet újra szinkronizálni.
              dbProjectList.data.projectList[i].uuid = ''
              let setUuidRes = await this.projectLocalService.setUuid(dbProjectList.data.projectList[i].clientId, dbProjectList.data.projectList[i].uuid)
              if(!setUuidRes) throw new Error('Cannot set uuid '+dbProjectList.data.projectList[i].clientId +' '+ dbProjectList.data.projectList[i].uuid)
            }
            projectList.push( dbProjectList.data.projectList[i] )
          }

          for(let i = 0; i < cloudProjectList.data.projectList.length; i++)
          {
            //Filter nélkül a már valaha letöltött projektek többször lennének benne a listában
            let filteredList = projectList.filter((project:ProjectListItem) => project.uuid == cloudProjectList.data.projectList[i].uuid)
            if(filteredList.length == 0)
              projectList.push({
                name: cloudProjectList.data.projectList[i].name,
                uuid: cloudProjectList.data.projectList[i].uuid,
                createdAt: cloudProjectList.data.projectList[i].createdAt,
                lastModified: cloudProjectList.data.projectList[i].lastModified,
                clientId: uuid(),
                syncStatus:'unknown'
              })
          }
        } else {
          projectList = dbProjectList.data.projectList
        }

        //Projekt állapotok beállítása
        for(let i = 0; i < projectList.length; i++)
        {
          let syncStatusRes =  await this.getSyncStatus(projectList[i].uuid, projectList[i].clientId)
          if(!syncStatusRes.success) throw new Error('Cannot get sync status of project '+projectList[i].name)
          projectList[i].syncStatus = syncStatusRes.data.syncStatus

          //Ha csak cloudban létezik a projekt, kliensen nem, akkor szüksége lesz egy új clientId-re ami alapján el lehet rakni az adatbázisba szükség esetén.
          if(projectList[i].syncStatus == 'cloud') projectList[i].clientId = uuid()
        }

        this.projectList.projectList = projectList
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/prepareProjectList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
