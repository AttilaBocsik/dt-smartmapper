//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { ProjectListItem } from '../../models/project-list-item.model'
import { SQLiteResult } from '../../models/sqlite-result.model'
import * as uuid from 'uuid';
import { User } from '../../classes/user.class';
import { SQLControllerService } from '../sql-controller.service';

@Injectable()
export class ProjectLocalService {

  constructor(private sqlController:SQLControllerService, private user: User){ }

  // ===DB FUNCS===
  /**
  *Új projekt létrehozása db-ben
  */
  async saveUnexisting(name:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(name)) return resolve({success: false, data: {}, message: 'takenProjectName'})

        let projectToSave = {
          name:name,
          uuid: "",
          clientId: uuid(),
          lastModified: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          clientDate: new Date().toISOString(),
          owner: this.user.getId(),
          syncAction: 'new'}

        let sql = 'INSERT INTO projects (name, uuid, clientId, lastModified, createdAt, clientDate, owner, syncAction ) VALUES (?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [projectToSave.name, projectToSave.uuid, projectToSave.clientId, projectToSave.lastModified, projectToSave.createdAt, projectToSave.clientDate, projectToSave.owner, projectToSave.syncAction])
        .then(async (dbRes:SQLiteResult) => {
          return resolve({ success: true, data: { project: projectToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('projectClass/saveUnexistingToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Cloud projekt létrehozása db-ben
  */
  async saveCloudProjectToDb(project:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(project.name)) return resolve({success: false, data: {}, message: 'takenProjectName'})

        let projectToSave = {
          name:project.name,
          uuid: project.uuid,
          clientId: project.clientId,
          lastModified: project.lastModified,
          createdAt: project.createdAt,
          clientDate: new Date().toISOString(),
          owner: this.user.getId(),
          syncAction:'none'
        }

        let sql = 'INSERT INTO projects (name, uuid, clientId, lastModified, createdAt, clientDate, owner, syncAction ) VALUES (?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [projectToSave.name, projectToSave.uuid, projectToSave.clientId, projectToSave.lastModified, projectToSave.createdAt, projectToSave.clientDate, projectToSave.owner, projectToSave.syncAction])
        .then(async (dbRes:SQLiteResult) => {
          return resolve({ success: true, data: { project: projectToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('projectClass/saveUnexistingToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  *Projekt törlése DB-ből clientId alapján
  */
  async deleteFromDb(clientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM projects WHERE clientId=? AND owner=?', [clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
            if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('deleteFromDb error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('projectClass/deleteFromDb error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

  /**
  *Projekt kikérése db-ből clientId alapján
  */
  async getFromDb(clientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: projekt olvasása local db-ből
        this.sqlController.db.executeSql('SELECT * FROM projects WHERE clientId=? AND owner=?', [clientId,this.user.getId()]).then((dbRes:SQLiteResult) => {
          if(dbRes.rows.length != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
          return resolve({success: true, data: {project: dbRes.rows.item(0)}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Lézetik-e a local db-ben az adott projekt clientId
  */
  async isClientIdExists(clientId: string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      if(clientId == '' || typeof clientId == undefined || clientId == null) return resolve(false)
      this.sqlController.db.executeSql('SELECT * FROM projects WHERE clientId=? AND owner=?', [clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error) => {
        console.log('isClientIdExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
  * Lézetik-e a local db-ben az adott projekt uuid
  */
  async isUuidExists(projectUuid: string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      if(projectUuid == '' || typeof projectUuid == undefined || projectUuid == null) return resolve(false)
      this.sqlController.db.executeSql('SELECT * FROM projects WHERE uuid=? AND owner=?', [projectUuid, this.user.getId()]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error) => {
        console.log('isUuidExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
  * Lézetik-e a local db-ben az adott projekt name
  */
  async isNameExists(name: string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      if(name == '' || typeof name == undefined || name == null) return resolve(false)
      this.sqlController.db.executeSql('SELECT * FROM projects WHERE name=? AND owner=?', [name, this.user.getId()]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error:any) => {
        console.log('isNameExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
  * A projekhez kapcsolódó syncAction lekérdezése a local db-ből
  */
  async getSyncAction(clientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: projekt olvasása local db-ből
        this.sqlController.db.executeSql('SELECT syncAction FROM projects WHERE clientId=? AND owner=?', [clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
          if(dbRes.rows.length != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
          return resolve({success: true, data: {syncAction:dbRes.rows.item(0).syncAction}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekthez kapcsolódó syncAction beállítása localdb-ben
  */
  async setSyncAction(clientId:string, syncAction: string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('UPDATE projects SET syncAction=? WHERE clientId=? AND owner=?', [syncAction, clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
          return resolve({success: true, data: {syncAction:syncAction}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/setSyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekthez kapcsolódó cloud uuid módosítása
  */
  public async setUuid(clientId:string, uuid: string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('UPDATE projects SET uuid=? WHERE clientId=? AND owner=?', [uuid, clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
          return resolve({success: true, data: {uuid:uuid}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/setSyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekt nevének módosítása
  */
  public async setName(clientId:string, name: string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(name)) return resolve({success: false, data: {}, message: 'takenProjectName'})
        this.sqlController.db.executeSql('UPDATE projects SET name=? WHERE clientId=? AND owner=?', [name, clientId, this.user.getId()]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'projectNotFound'})
          return resolve({success: true, data: {name:name}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/setSyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Lokálisan létező projektek lekérdezése az adatbázisból
  */
  async getListFromLocalDb() : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try{
        this.sqlController.db.executeSql('SELECT * FROM projects WHERE owner=?', [this.user.getId()]).then((dbRes:SQLiteResult) => {
          let projectList: Array<ProjectListItem> = []
          for(let i = 0; i < dbRes.rows.length; i++)
          {
            projectList.push({name: dbRes.rows.item(i).name,
            clientId: dbRes.rows.item(i).clientId,
            uuid: dbRes.rows.item(i).uuid,
            createdAt: dbRes.rows.item(i).createdAt,
            lastModified: dbRes.rows.item(i).lastModified,
            syncStatus:'unknown'
            })
          }
          return resolve({success: true, data: {projectList:projectList}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromLocalDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
