//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { SQLiteResult } from '../../models/sqlite-result.model'
import { SQLControllerService } from '../sql-controller.service';
import { User } from '../../classes/user.class';
import { LayerList } from '../../classes/layer-list.class';
import { Layer } from '../../classes/layer.class';
import { ProjectLocalService } from '../project/project-local.service';
import { FeatureLocalService } from '../feature/feature-local.service';
import * as uuid from 'uuid'

@Injectable()
export class LayerLocalService {

  constructor(private sqlController:SQLControllerService,
    private layerList:LayerList,
    private projectLocalService:ProjectLocalService,
    private featureLocalService:FeatureLocalService,
    private user:User){

  }

  /**
  *Új réteg létrehozása db-ben
  */
  async saveUnexisting(name:string, featureType:string, srs:string, projectUuid:string, attributeSchema:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(name, projectUuid)) return resolve({success: false, data: {}, message: 'takenLayerName'})
        if(!await this.projectLocalService.isClientIdExists(projectUuid)) return resolve({success: false, data: {}, message: 'projectNotFound'})

        let layerToSave = {
          name:name,
          uuid: '',
          clientId: uuid(),
          owner: this.user.getId(),
          projectUuid: projectUuid,
          featureType: featureType,
          srs: srs,
          lastModified: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          attributeSchema: JSON.stringify(attributeSchema),
          opacity: 0
        }

        let sql = 'INSERT INTO layers (name, uuid, clientId, owner, projectUuid, featureType, srs, lastModified, createdAt, attributeSchema, opacity ) VALUES (?,?,?,?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [layerToSave.name, layerToSave.uuid, layerToSave.clientId, layerToSave.owner, layerToSave.projectUuid, layerToSave.featureType, layerToSave.srs,  layerToSave.lastModified, layerToSave.createdAt, layerToSave.attributeSchema, layerToSave.opacity])
        .then(async (dbRes:SQLiteResult) => {
          layerToSave.attributeSchema = JSON.parse(layerToSave.attributeSchema)
          return resolve({ success: true, data: { layer: layerToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('layerClass/saveUnexistingToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('layerClass/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Cloud réteg létrehozása db-ben
  */
  async saveCloudLayerToDb(layer:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(layer.name, layer.projectUuid)) return resolve({success: false, data: {}, message: 'takenProjectName'})

        let layerToSave = {
          name:layer.name,
          uuid: layer.uuid,
          clientId: layer.clientId,
          owner: this.user.getId(),
          projectUuid: layer.projectUuid,
          featureType: layer.featureType,
          srs: layer.srs,
          lastModified: layer.lastModified,
          createdAt: layer.createdAt,
          attributeSchema: layer.attributeSchema,
          opacity: 0
        }

      let sql = 'INSERT INTO layers (name, uuid, clientId, owner, projectUuid, featureType, srs, lastModified, createdAt, attributeSchema, opacity ) VALUES (?,?,?,?,?,?,?,?,?,?,?)'

      this.sqlController.db.executeSql(sql, [layerToSave.name, layerToSave.uuid, layerToSave.clientId, layerToSave.owner, layerToSave.projectUuid, layerToSave.featureType, layerToSave.srs,  layerToSave.lastModified, layerToSave.createdAt, layerToSave.attributeSchema, layerToSave.opacity])
        .then(async (dbRes:SQLiteResult) => {
          return resolve({ success: true, data: { layer: layerToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('layerClass/saveCloudLayerToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('layerClass/saveCloudLayerToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  *Réteg törlése DB-ből
  */
  async deleteFromDb(clientId:string, projectUuid:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM layers WHERE clientId=? AND owner=? AND projectUuid=?', [clientId, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
            if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('deleteFromDb error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('layerClass/deleteFromDb error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

  /**
  *Réteg törlése DB-ből projekt szerint
  */
  async deleteFromDbByProject(projectUuid:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM layers WHERE owner=? AND projectUuid=?', [this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
            if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('deleteFromDbByProject error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('layerClass/deleteFromDbByProject error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

  /**
  * Cloud projekt törléskor nullázni kell az uuid-ket
  */
  async removeUuidByProject(projectClientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql("UPDATE layers SET uuid='' WHERE owner=? AND projectUuid=?", [ this.user.getId(), projectClientId]).then((dbRes:SQLiteResult) => {
            if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('removeClientIdByProject error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('layerClass/removeClientIdByProject error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

 /**
  *Réteg kikérése db-ből clientId alapján
  */
 async getFromDb(clientId:string, projectUuid:string) : Promise<AsyncResponse>
 {
   return new Promise<AsyncResponse>( async (resolve:Function)=>{
     try{
       let featureDeleteRes = await this.featureLocalService.deleteFromDbByLayer(clientId, projectUuid)
       if(!featureDeleteRes.success) throw new Error('Cannot delete features from localDB by layerId! ' +featureDeleteRes.message )

       this.sqlController.db.executeSql('SELECT * FROM layers WHERE clientId=? AND owner=?  AND projectUuid=?', [clientId, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
         if(dbRes.rows.length != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
         let layer = dbRes.rows.item(0)
         layer.attributeSchema = JSON.parse(layer.attributeSchema)
         return resolve({success: true, data: {layer: layer}, message: ''})
       }, (error) => {
         return resolve({success: false, data: {}, message: error})
       })
     } catch (ex) {
       //TODO: Log service integration
       console.error('layerClass/saveUnexistingToDb error. Ex:', ex)
       return resolve({success: false, data: {}, message: 'applicationError'})
     }
   })
 }

  /**
  * Lézetik-e a local db-ben az adott réteg clientId
  */
  async isClientIdExists(clientId: string, projectUuid:string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      this.sqlController.db.executeSql('SELECT * FROM layers WHERE clientId=? AND owner=? AND projectUuid=?', [clientId, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error) => {
        console.log('isClientIdExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
  * Lézetik-e a local db-ben az adott réteg clientId
  */
  async isUuidExists(uuid: string, projectUuid:string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      this.sqlController.db.executeSql('SELECT * FROM layers WHERE uuid=? AND owner=? AND projectUuid=?', [uuid, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error) => {
        console.log('isClientIdExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
 * Lézetik-e a local db-ben az adott réteg name
 */
  async isNameExists(name: string, projectUuid:string) : Promise<boolean>
  {
    return new Promise<boolean>((resolve: Function) => {
      this.sqlController.db.executeSql('SELECT * FROM layers WHERE name=? AND owner=? AND projectUuid=?', [name, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error:any) => {
        console.log('isNameExists error:', error)
        return resolve(false)
      })
    })
  }

  /**
  * Feature lista lekérése local db-ből
  */
  async getFeatureListFromLocalDb(uuid: string, projectUuid:string)  : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        this.sqlController.db.executeSql('SELECT * FROM features WHERE uuid=? AND owner=? AND projectUuid=?', [uuid, this.user.getId(), projectUuid]).then((data) => {
          if (data) return resolve({success: true,data: data, message:''})
          return resolve({success: false, data: {}, message: 'Failed to request data'})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch(ex) {
        //TODO: Log service integration
        console.error('projectClass/getLayerListFromDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteg státuszát (csak lokálisan létezik, csak cloudban vagy itt és ott is létezik) megadó metódus.
  */
  async getSyncStatus(uuid:string, clientId:string, projectUuid:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(uuid == '') return resolve({success:true, data:{syncStatus:'local'}, message:''})
        if(clientId == '') return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (await this.isUuidExists(uuid,projectUuid) && await this.isClientIdExists(clientId,projectUuid)) return resolve({success:true, data:{syncStatus:'synced'}, message:''})
        if (!await this.isUuidExists(uuid,projectUuid) && !await this.isClientIdExists(clientId,projectUuid)) return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (uuid == '' && await this.isClientIdExists(clientId,projectUuid)) return resolve({success:true, data:{syncStatus:'local'}, message:''})
        throw new Error('layer not found:'+ uuid + ' ' +  clientId)
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerLocalService/getSyncStatus error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteghez kapcsolódó clientid módosítása
  */
  public async setClientId(clientId:string, newClientId: string, projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('UPDATE layers SET clientId=? WHERE clientId=? AND owner=? AND projectUuid=?', [newClientId, clientId, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
          return resolve({success: true, data: {clientId:clientId}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerLocalService/setClientId error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteghez kapcsolódó cloud uuid módosítása
  */
  public async setUuid(clientId:string, uuid: string, projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('UPDATE layers SET uuid=? WHERE clientId=? AND owner=? AND projectUuid=?', [uuid, clientId, this.user.getId(), projectUuid]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
          return resolve({success: true, data: {uuid:uuid}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerLocalService/setUuid error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteg nevének módosítása
  */
  public async setName(clientId:string, name: string, projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(await this.isNameExists(name, projectUuid)) return resolve({success: false, data: {}, message: 'takenProjectName'})
        this.sqlController.db.executeSql('UPDATE layers SET name=? WHERE clientId=? AND owner=? AND projectUuid=?', [name, clientId, this.user.getId(),projectUuid]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'layerNotFound'})
          return resolve({success: true, data: {name:name}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerLocalService/setName error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekthez tartozó rétegek listájának lekérdezése a layers localdb táblából projekt uuid alapján
  */
  async getListFromDb(projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        this.sqlController.db.executeSql('SELECT * FROM layers WHERE projectUuid=? AND owner=?', [projectUuid, this.user.getId()]).then( async (dbRes:SQLiteResult) => {
          let list: Array<Layer> = []
          for(let i = 0; i < dbRes.rows.length; i++)
          {
            let getSyncStatusRes = await this.getSyncStatus(dbRes.rows.item(i).uuid, dbRes.rows.item(i).clientId, projectUuid)
            if(!getSyncStatusRes.success) return resolve({success: false, data: {}, message: 'Cannot get sync status :'+dbRes.rows.item(i).uuid+' '+dbRes.rows.item(i).clientId})
            let tempLayer = new Layer()
            tempLayer.name = dbRes.rows.item(i).name
            tempLayer.clientId = dbRes.rows.item(i).clientId
            tempLayer.uuid = dbRes.rows.item(i).uuid
            tempLayer.projectUuid = projectUuid,
            tempLayer.createdAt = dbRes.rows.item(i).createdAt
            tempLayer.lastModified = dbRes.rows.item(i).lastModified
            tempLayer.featureType = dbRes.rows.item(i).featureType
            tempLayer.srs = dbRes.rows.item(i).srs
            tempLayer.attributeSchema = JSON.parse(dbRes.rows.item(i).attributeSchema)
            tempLayer.opacity = dbRes.rows.item(i).opacity
            tempLayer.syncStatus = getSyncStatusRes.data.syncStatus
            list.push(tempLayer)
          }
          this.layerList.layerList = list
          return resolve({success: true, data: {layerList:list}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch(ex) {
        //TODO: Log service integration
        console.error('layerListClass/getListFromDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
