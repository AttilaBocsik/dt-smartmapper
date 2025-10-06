//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { IFeature } from '../../models/feature.model'
import { SQLiteResult } from '../../models/sqlite-result.model'
import { SQLControllerService } from '../sql-controller.service';
import { User } from '../../classes/user.class';
import * as uuid from 'uuid'

@Injectable()
export class FeatureLocalService {

  constructor(private sqlController:SQLControllerService, private user:User){ }

  /**
  *Új feature létrehozása db-ben
  */
  async saveUnexisting(projectClientId:string, layerClientId:string, geoJsonFeature:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        let attrSearchText: string = ""
        for(let i = 0; i < geoJsonFeature.properties.attributes.length; i++) attrSearchText += geoJsonFeature.properties.attributes[i].value
        attrSearchText = attrSearchText.replace(' ', '')

        geoJsonFeature.properties.layerClientId = layerClientId
        let featureToSave : IFeature = {
          uuid: '',
          clientId: uuid(),
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(geoJsonFeature),
          syncAction: 'new',
          images: JSON.stringify([]),
          attrSearchText:attrSearchText
        }
          console.log('saved new ft:', featureToSave)

        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images, attrSearchText ) VALUES (?,?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction, featureToSave.images, featureToSave.attrSearchText])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = geoJsonFeature
          featureToSave.images = featureToSave.images
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/saveUnexistingToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  *Cloud-ban létező feature létrehozása db-ben
  */
  async saveCloudFeature(projectClientId:string, layerClientId:string,  cloudFeature:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        let attrSearchText: string = ""
        for(let i = 0; i < cloudFeature.properties.attributes.length; i++) attrSearchText += cloudFeature.properties.attributes[i].value
        attrSearchText = attrSearchText.replace(' ', '')

        cloudFeature.properties.layerClientId = layerClientId
        let featureToSave : IFeature = {
          uuid: cloudFeature.properties.attributeId,
          clientId: uuid(),
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(cloudFeature),
          syncAction: 'none',
          images: JSON.stringify(cloudFeature.properties.images),
          attrSearchText:attrSearchText
        }

        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images, attrSearchText ) VALUES (?,?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction,featureToSave.images, featureToSave.attrSearchText])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = cloudFeature
          //featureToSave.images = images
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/saveUnexistingToDb-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/saveUnexistingToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Feature módosítása
  */
  public async modify(clientId:string, layerClientId:string, projectClientId:string, geoJsonFeature:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{

        let attrSearchText: string = ""
        for(let i = 0; i < geoJsonFeature.properties.attributes.length; i++) attrSearchText += geoJsonFeature.properties.attributes[i].value
        attrSearchText = attrSearchText.replace(' ', '')

        let getRes = await this.getOne(clientId, layerClientId, projectClientId)
        if(!getRes.success) return resolve({success: false, data: {}, message: 'featureNotFound'})


        let deleteRes = await this.deleteOneFromDb(clientId, layerClientId, projectClientId)
        if(!deleteRes.success) throw new Error('Cannot delete feature')

        geoJsonFeature.properties.layerClientId = layerClientId

        let featureToSave : IFeature = {
          uuid: getRes.data.feature.uuid,
          clientId: clientId,
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(geoJsonFeature),
          syncAction: 'new',
          images: JSON.stringify( getRes.data.feature.images),
          attrSearchText: attrSearchText
        }
        //console.log('modify: ', featureToSave)
        if( getRes.data.feature.syncAction != 'new' &&  getRes.data.feature.syncAction != 'delete') featureToSave.syncAction = 'modify'

        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images, attrSearchText ) VALUES (?,?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction, featureToSave.images, featureToSave.attrSearchText])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = geoJsonFeature
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/modify-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })
        /*//TODO: should change this with a clever sql command
        let syncActionRes = await this.getSyncAction(clientId, layerClientId, projectClientId)
        let syncActionChange = ''
        if(syncActionRes.data.syncAction != 'new' && syncActionRes.data.syncAction != 'delete') syncActionChange = ", syncAction='modify'"
        this.sqlController.db.executeSql('UPDATE features SET geoJsonFeature=? '+syncActionChange+' WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=?', [JSON.stringify(geoJsonFeature), clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'featureNotFound'})
          return resolve({success: true, data: {feature:geoJsonFeature}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })*/
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/modify error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Új feature szinkron utáni frissítése
  */
  public async updateSyncedNewFeature(clientId:string, layerClientId:string, projectClientId:string, serverFeature: any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{

        let getRes = await this.getOne(clientId, layerClientId, projectClientId)

        if(!getRes.success) return resolve({success: false, data: {clientId:clientId}, message: 'featureNotFound'})

        let geoJsonFeature : any = getRes.data.feature.geoJsonFeature
        let deleteRes = await this.deleteOneFromDb(clientId, layerClientId, projectClientId)
        if(!deleteRes.success) throw new Error('Cannot delete feature')

        geoJsonFeature.properties.layerClientId = layerClientId
        geoJsonFeature.properties.attributeId = serverFeature.attributeId
        geoJsonFeature.properties.geometryId = serverFeature.geometryId

        let featureToSave : IFeature = {
          uuid: serverFeature.attributeId,
          clientId: clientId,
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(geoJsonFeature),
          images: JSON.stringify( getRes.data.feature.images),
          syncAction: 'none',
          attrSearchText: getRes.data.feature.attrSearchText
        }
        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images,  attrSearchText) VALUES (?,?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction, featureToSave.images, featureToSave.attrSearchText])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = geoJsonFeature
          //console.log('feature lekerdezese sync utan(feature-local.service)', await this.getOne(clientId, layerClientId, projectClientId))
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/updateSyncedNewFeature-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/updateSyncedNewFeature error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Img hozzáadása
  */
  public async addLocalImage(clientId:string, layerClientId:string, projectClientId:string, imageClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{

        let getRes = await this.getOne(clientId, layerClientId, projectClientId)
        if(!getRes.success) return resolve({success: false, data: {}, message: 'featureNotFound'})
        let filteredImgs = getRes.data.feature.images.filter( (img:any) => img.clientId == imageClientId )

        if(filteredImgs.length > 0) return resolve({success: false, data: {}, message: 'imageAlreadyExists'})

        let deleteRes = await this.deleteFromDb([clientId], layerClientId, projectClientId)
        if(!deleteRes.success) throw new Error('Cannot delete feature')

        getRes.data.feature.images.push({clientId:imageClientId, uuid: '', syncAction:'new'})
        let featureToSave : IFeature = {
          uuid: getRes.data.feature.uuid,
          clientId: clientId,
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(getRes.data.feature.geoJsonFeature),
          syncAction: getRes.data.feature.syncAction,
          images:  JSON.stringify(getRes.data.feature.images),
          attrSearchText: getRes.data.feature.attrSearchText
        }

        if( getRes.data.feature.syncAction != 'new' &&  getRes.data.feature.syncAction != 'delete') featureToSave.syncAction = 'modify'

        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images ) VALUES (?,?,?,?,?,?,?,?)'
        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction, featureToSave.images])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = JSON.parse(featureToSave.geoJsonFeature)
          featureToSave.images = JSON.parse(featureToSave.images)
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/addLocalImage-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/addLocalImage error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Img törlése
  */
  public async deleteLocalImage(clientId:string, layerClientId:string, projectClientId:string, imageClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{

        let getRes = await this.getOne(clientId, layerClientId, projectClientId)
        if(!getRes.success) return resolve({success: false, data: {}, message: 'featureNotFound'})

        let filteredImgs = getRes.data.feature.images.filter( (img:any) => img.clientId == imageClientId )

        if(filteredImgs.length < 1) return resolve({success: false, data: {}, message: 'imageDoesntExists'})

        let deleteRes = await this.deleteFromDb([clientId], layerClientId, projectClientId)
        if(!deleteRes.success) throw new Error('Cannot delete feature')

        getRes.data.feature.images = getRes.data.feature.images.filter((img:any) => img.clientId != imageClientId)

        let featureToSave : IFeature = {
          uuid: getRes.data.feature.uuid,
          clientId: clientId,
          owner: this.user.getId(),
          projectClientId:projectClientId,
          layerClientId:layerClientId,
          geoJsonFeature: JSON.stringify(getRes.data.feature.geoJsonFeature),
          syncAction: getRes.data.feature.syncAction,
          images:  JSON.stringify(getRes.data.feature.images),
          attrSearchText: getRes.data.feature.attrSearchText
        }

        if( getRes.data.feature.syncAction != 'new' &&  getRes.data.feature.syncAction != 'delete') featureToSave.syncAction = 'modify'

        let sql = 'INSERT INTO features (uuid, clientId, owner, projectClientId, layerClientId, geoJsonFeature, syncAction, images ) VALUES (?,?,?,?,?,?,?,?)'

        this.sqlController.db.executeSql(sql, [featureToSave.uuid, featureToSave.clientId, featureToSave.owner, featureToSave.projectClientId, featureToSave.layerClientId, featureToSave.geoJsonFeature, featureToSave.syncAction, featureToSave.images])
        .then(async (dbRes:SQLiteResult) => {
          featureToSave.geoJsonFeature = JSON.parse(featureToSave.geoJsonFeature)
          featureToSave.images = JSON.parse(featureToSave.images)
          return resolve({ success: true, data: { feature: featureToSave }, message: '' })
        }, (error:any) => {
          //TODO: Log service integration
          console.error('FeatureLocalService/addLocalImage-executeSql error. Ex:', error)
          return resolve({success: false, data: {}, message: 'applicationError'})
        })

      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/addLocalImage error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Feature syncAction módosítás
  */
  public async setSyncAction(clientId:string, layerClientId:string, projectClientId:string, syncAction:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql("UPDATE features SET syncAction=? WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=? AND uuid != ''", [syncAction, clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'featureNotFound'})
          return resolve({success: true, data: {syncAction:syncAction}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/setSyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Feature syncAction módosítás
  */
  public async setSyncActionByClientIdList(clientIdList:Array<string>, layerClientId:string, projectClientId:string, syncAction:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('UPDATE features SET syncAction=? WHERE clientId IN (?)  AND owner=? AND layerClientId=? AND projectClientId=?', [syncAction, clientIdList, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          return resolve({success: true, data: {syncAction:syncAction}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/setSyncActionByClientIdList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Feature syncAction módosítás (tömegesen)
  */
  public async setManySyncAction(layerClientId:string, projectClientId:string, syncActionFrom:string, syncActionTo:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql("UPDATE features SET syncAction=? WHERE syncAction=? AND owner=? AND layerClientId=? AND projectClientId=? AND uuid != '' ", [syncActionTo,  syncActionFrom, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          //if(dbRes.rowsAffected != 1) return resolve({success: false, data: {}, message: 'featureNotFound'})
          return resolve({success: true, data: {syncActionFrom:syncActionFrom, syncActionTo:syncActionTo}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/setManySyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
   * Feature syncAction lekérés
   */
  async getSyncAction(clientId:string, layerClientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql('SELECT syncAction FROM features WHERE clientId=? AND owner=?  AND layerClientId=? AND projectClientId=?', [clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          if(dbRes.rows.length != 1) return resolve({success: false, data: {}, message: 'featureNotFound'})
          let feature = dbRes.rows.item(0)
          return resolve({success: true, data: {syncAction: feature.syncAction}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerClass/getSyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Egy feature lekérése
  */
  public async getOne(clientId:string, layerClientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.sqlController.db.executeSql("SELECT * FROM features WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=? AND syncAction!='delete'", [clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          if(dbRes.rows.length != 1) return resolve({success: false, data: {}, message: 'featureNotFound'})
          let feature = dbRes.rows.item(0)
          feature.geoJsonFeature = JSON.parse(feature.geoJsonFeature)
          feature.images = JSON.parse(feature.images)
          feature.geoJsonFeature.properties.layerClientId = layerClientId
          return resolve({success: true, data: {feature: feature}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/getOne error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * FeatureList lekérése
  */
  public async getFeatureList(layerClientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: deleted syncaction nem szabad visszaadnia!
        this.sqlController.db.executeSql("SELECT * FROM features WHERE layerClientId=? AND projectClientId=? AND syncAction!='delete'", [ layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          let featureList :Array<IFeature> = []
          for(let i = 0; i < dbRes.rows.length; i++)
          {
            let tmpFt = JSON.parse( dbRes.rows.item(i).geoJsonFeature )
            tmpFt.properties.clientId =  dbRes.rows.item(i).clientId
            tmpFt.type =  'Feature'
            featureList.push(tmpFt)
          }
          return resolve({success: true, data: {featureList: featureList}, message: ''})
        }, (error) => {
          console.log('gt ft list err: ', error)
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/getFeatureList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * FeatureList lekérése
  */
  public async getFeatureClientAndUuidList(layerClientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: deleted syncaction nem szabad visszaadnia!
        this.sqlController.db.executeSql("SELECT uuid, clientId FROM features WHERE owner=? AND layerClientId=? AND projectClientId=? AND syncAction!='delete'", [ this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          let featureList :Array<any> = []
          for(let i = 0; i < dbRes.rows.length; i++) featureList.push( {uuid: dbRes.rows.item(i).uuid, clientId: dbRes.rows.item(i).clientId} )
          return resolve({success: true, data: {featureList: featureList}, message: ''})
        }, (error) => {
          console.log('gt ft list err: ', error)
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/getFeatureList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * FeatureList lekérése syncAction szerint
  */
  public async getAllFeatureList(layerClientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: deleted syncaction nem szabad visszaadnia!
        this.sqlController.db.executeSql("SELECT * FROM features WHERE owner=? AND layerClientId=? AND projectClientId=? AND syncAction!='delete'", [this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
          let featureList :Array<IFeature> = []
          for(let i = 0; i < dbRes.rows.length; i++)
          {
            let tmpFt = dbRes.rows.item(i)
            tmpFt.geoJsonFeature = JSON.parse(tmpFt.geoJsonFeature)
            tmpFt.geoJsonFeature.properties.initClientId = tmpFt.clientId
            tmpFt.images = JSON.parse(tmpFt.images)
            featureList.push(tmpFt)
          }
          return resolve({success: true, data: {featureList: featureList}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/getFeatureListBySyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
  /**
  * FeatureList lekérése syncAction szerint
  */
  public async getFeatureListBySyncAction(layerClientId:string, projectClientId:string, syncAction:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        //TODO: deleted syncaction nem szabad visszaadnia!
        this.sqlController.db.executeSql("SELECT * FROM features WHERE owner=? AND layerClientId=? AND projectClientId=? AND syncAction=?", [this.user.getId(), layerClientId, projectClientId, syncAction]).then((dbRes:SQLiteResult) => {
          let featureList :Array<IFeature> = []
          for(let i = 0; i < dbRes.rows.length; i++)
          {
            let tmpFt = dbRes.rows.item(i)
            tmpFt.geoJsonFeature = JSON.parse(tmpFt.geoJsonFeature)
            tmpFt.geoJsonFeature.properties.initClientId = tmpFt.clientId
            tmpFt.images = JSON.parse(tmpFt.images)
            featureList.push(tmpFt)
          }
          return resolve({success: true, data: {featureList: featureList}, message: ''})
        }, (error) => {
          return resolve({success: false, data: {}, message: error})
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureLocalService/getFeatureListBySyncAction error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  *1db Feature törlése DB-ből
  */
  async deleteOneFromDb(clientId:string, layerClientId:string, projectClientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM features WHERE clientId=? AND owner=? AND layerClientId=? AND projectClientId=?', [clientId, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
            //console.log('deleteres:', clientId, dbRes.rowsAffected)
            if(dbRes.rowsAffected < 1) return resolve({success: false, data: { feature: {clientId:clientId, layerClientId:layerClientId, projectClientId:projectClientId}}, message: 'featureNotFound'})
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('deleteFromDb error:', error)
            return resolve({success: true, data: {}, message: 'localDatabaseError'})
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('layerClass/deleteFromDb error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

  /**
  *Feature törlése DB-ből
  */
  async deleteFromDb(clientIdArray:Array<string>, layerClientId:string, projectClientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM features WHERE clientId IN (?) AND owner=? AND layerClientId=? AND projectClientId=?', [clientIdArray, this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
            if(dbRes.rowsAffected != clientIdArray.length) return resolve({success: false, data: {}, message: 'featureNotFound'})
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
  *Feature törlése DB-ből layer szerint
  */
  async deleteFromDbByLayer(projectClientId:string,layerClientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM features WHERE owner=? AND projectClientId=? AND layerClientId=?', [this.user.getId(), projectClientId, layerClientId]).then((dbRes:SQLiteResult) => {
            return resolve({success: true, data: {}, message: ''})
          }, (error) => {
            console.log('deleteFromDb error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('layerClass/deleteFromDbByLayer error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }

  /**
  *Feature törlése DB-ből projekt szerint
  */
  async deleteFromDbByProject(projectClientId:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          this.sqlController.db.executeSql('DELETE FROM features WHERE owner=? AND projectClientId=?', [this.user.getId(), projectClientId]).then((dbRes:SQLiteResult) => {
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
  * Keresés egy konkrét rétegben
  */
  async searchInLayer(layerClientId:string, projectClientId:string, text:string) : Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
        try {
          text = text.toLowerCase()
          this.sqlController.db.executeSql("SELECT * FROM features WHERE owner=? AND layerClientId=? AND projectClientId=? AND syncAction!='delete' AND (attrSearchText LIKE '%"+text+"%')", [ this.user.getId(), layerClientId, projectClientId]).then((dbRes:SQLiteResult) => {
            let featureList :Array<IFeature> = []
            for(let i = 0; i < dbRes.rows.length; i++)
            {
              let tmpFt = dbRes.rows.item(i)
              console.log('search res feature: ', text, tmpFt)
              tmpFt.geoJsonFeature = JSON.parse(tmpFt.geoJsonFeature)
              tmpFt.geoJsonFeature.properties.initClientId = tmpFt.clientId
              tmpFt.images = JSON.parse(tmpFt.images)
              featureList.push(tmpFt)
            }
            return resolve({success: true, data: {featureList: featureList}, message: ''})
          }, (error) => {
            console.log('searchInLayer error:', error)
            return resolve(false)
          })
        } catch (ex) {
          //TODO: Log service integration
          console.error('FeatureLocalService/searchInLayer error. Ex:', ex)
          return resolve({success: false, data: {}, message: 'applicationError'})
        }
    })
  }
}
