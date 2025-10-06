//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { Project } from '../../classes/project.class';
import { User } from '../../classes/user.class';
import { Layer } from '../../classes/layer.class';
import { LayerList } from '../../classes/layer-list.class';
import { LayerLocalService } from './layer-local.service';
import { LayerCloudService } from './layer-cloud.service';
import { FeatureLocalService } from '../feature/feature-local.service';
import { FeatureService } from '../feature/feature.service';
import { ImageService } from '../image/image.service';
import { AppManagerService }   from '../app-manager.service'
import * as uuid from 'uuid'

@Injectable()
export class LayerService {

  constructor(private project:Project,
    private layerLocalService:LayerLocalService,
    private featureLocalService:FeatureLocalService,
    private appManagerService:AppManagerService,
    private user:User,
    private layerList:LayerList,
    private featureService:FeatureService,
    private imageService: ImageService,
    private layerCloudService:LayerCloudService){

  }

  /**
  * A réteg adatainak betöltését clientId alapján elvégző metódus. Betölti a local DB-ből a rendelkezésre álló infókat,
  * megfelelő internetkapcsolat esetén ellenőrzi a réteg állapotát a szerveren.
  */
  async loadData(uuid:string, clientId:string, projectClientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(projectClientId != this.project.clientId) throw new Error('Not opened project!')
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId, projectClientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status1: '+clientId)
        let syncStatus = getSyncStatusRes.data.syncStatus

        if(syncStatus == 'local') if(! await this.layerLocalService.isClientIdExists(clientId, projectClientId)) throw new Error('Unknown clientId!  '+clientId)

        if(syncStatus == 'cloud' && this.appManagerService.isOnline)
        {
          let layerFromCloudRes = await this.layerCloudService.getFromCloud(uuid, this.project.uuid)
          if(!layerFromCloudRes.success) throw new Error('Cannot get project from cloud: '+uuid)

          if(await this.layerLocalService.isClientIdExists(clientId, projectClientId)) throw new Error('Known uuid, not cloud layer!  '+clientId)

          let saveToLocalDbRes = await this.layerLocalService.saveCloudLayerToDb({
            name:layerFromCloudRes.data.layer.name,
            uuid: layerFromCloudRes.data.layer.uuid,
            clientId: clientId,
            projectUuid: projectClientId,
            featureType: layerFromCloudRes.data.layer.featureType,
            srs: layerFromCloudRes.data.layer.srs,
            lastModified: layerFromCloudRes.data.layer.lastModified,
            createdAt: layerFromCloudRes.data.layer.createdAt,
            attributeSchema: layerFromCloudRes.data.layer.attributeSchema,
            owner: this.user.getId(),
            syncAction:'none'
          })
          if(!saveToLocalDbRes.success) throw new Error('Cannot save cloud layer to local db: '+clientId)
        }

        if(! await this.layerLocalService.isClientIdExists(clientId,projectClientId)) throw new Error('Unknown clientId!  '+clientId)
        //if(! await this.layerLocalService.isUuidExists(uuid,projectClientId)) throw new Error('Unknown uuid!  '+uuid)

        let layerFromDb = await this.layerLocalService.getFromDb(clientId, projectClientId)
        if(!layerFromDb.success) throw new Error('Unknown layer id in the DB: '+clientId)

        getSyncStatusRes = await this.getSyncStatus(uuid, clientId, projectClientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status2: '+clientId)
        syncStatus = getSyncStatusRes.data.syncStatus

        return resolve({success:true, data:{layer:layerFromDb.data.layer}, message:''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/open error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteg státuszát (csak lokálisan létezik, csak cloudban vagy itt és ott is létezik) megadó metódus.
  */
  async getSyncStatus(uuid:string, clientId:string, projectClientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if(uuid == '') return resolve({success:true, data:{syncStatus:'local'}, message:''})
        if(clientId == '') return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (await this.layerLocalService.isUuidExists(uuid, projectClientId) && await this.layerLocalService.isClientIdExists(clientId, projectClientId)) return resolve({success:true, data:{syncStatus:'synced'}, message:''})
        if (!await this.layerLocalService.isUuidExists(uuid, projectClientId) && !await this.layerLocalService.isClientIdExists(clientId, projectClientId)) return resolve({success:true, data:{syncStatus:'cloud'}, message:''})
        if (uuid == '' && await this.layerLocalService.isClientIdExists(clientId, projectClientId)) return resolve({success:true, data:{syncStatus:'local'}, message:''})
        throw new Error('Project not found:'+ uuid + ' ' +  clientId)
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/getSyncStatus error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Réteg szinkronizálása
  */
  async sync( uuid:string, clientId:string, projectClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        console.log('sync layer: ', uuid, clientId)
        if(!this.appManagerService.isOnline) throw new Error('No internet connection')
        if(projectClientId != this.project.clientId) throw new Error('Not opened project!')
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId, projectClientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status: '+ getSyncStatusRes.message)

        if(getSyncStatusRes.data.syncStatus == 'local')
        {
          let getLayerFromDbRes = await this.layerLocalService.getFromDb(clientId, projectClientId)
          if(!getLayerFromDbRes.success) throw new Error('Cannot get sync status: '+ getLayerFromDbRes.message)
          let localLayer = getLayerFromDbRes.data.layer

          let syncUnexistingRes = await this.layerCloudService.syncUnexisting(this.project.uuid, localLayer.name, localLayer.srs, localLayer.featureType, localLayer.attributeSchema.uuid)
          if(!syncUnexistingRes.success) throw new Error('Cannot sync project!'+ syncUnexistingRes.message)

          let updateUuidRes = await this.layerLocalService.setUuid(clientId, syncUnexistingRes.data.layer.uuid, projectClientId)
          if(!updateUuidRes.success) throw new Error('Cannot set cloud uuid'+ updateUuidRes.message)

        }

        if(getSyncStatusRes.data.syncStatus == 'synced')
        {
          let getLayerFromDbRes = await this.layerLocalService.getFromDb(clientId, projectClientId)
          if(!getLayerFromDbRes.success) throw new Error('Cannot get sync status: '+ getLayerFromDbRes.message)
          let localLayer = getLayerFromDbRes.data.layer

          let layerFromCloudRes = await this.layerCloudService.getFromCloud(uuid, this.project.uuid)
          if(!layerFromCloudRes.success) throw new Error('Cannot get layer from cloud: '+uuid)
          let cloudLayer = layerFromCloudRes.data.layer
          if(cloudLayer.name != localLayer.name)
          {
            let setNameInCloudRes = await this.layerCloudService.setNameInCloud(uuid, this.project.name, this.project.uuid)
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
        }

        if(getSyncStatusRes.data.syncStatus == 'cloud')
        {
          let layerFromCloudRes = await this.layerCloudService.getFromCloud(uuid, this.project.uuid)
          if(!layerFromCloudRes.success) throw new Error('Cannot get layer from cloud: '+this.project.uuid)

          if(await this.layerLocalService.isClientIdExists(clientId, projectClientId)) throw new Error('Known clientId, not cloud layer!  '+clientId)

          let saveToLocalDbRes = await this.layerLocalService.saveCloudLayerToDb({
            name:layerFromCloudRes.data.layer.name,
            uuid: layerFromCloudRes.data.layer.uuid,
            clientId: clientId,
            projectUuid: projectClientId,
            featureType: layerFromCloudRes.data.layer.featureType,
            srs: layerFromCloudRes.data.layer.srs,
            lastModified: layerFromCloudRes.data.layer.lastModified,
            createdAt: layerFromCloudRes.data.layer.createdAt,
            attributeSchema: JSON.stringify(layerFromCloudRes.data.layer.attributeSchema)
          })
          if(!saveToLocalDbRes.success) throw new Error('Cannot save layer project to local db: '+clientId)
        } 

        let getLayerFromDbRes = await this.layerLocalService.getFromDb(clientId, projectClientId)
        if(!getLayerFromDbRes.success) throw new Error('Cannot get sync status: '+ getLayerFromDbRes.message)

        let featureSyncRes = await this.featureService.syncLayerFeatureList(this.project.clientId, getLayerFromDbRes.data.layer.clientId, this.project.uuid, getLayerFromDbRes.data.layer.uuid)
        if(!featureSyncRes.success) throw new Error('Cannot sync features: '+ featureSyncRes.message)
        if(featureSyncRes.success){
          //innen indul a image szinkronizáció
          let imageSyncRes = await this.imageService.syncImagesListCloudLocal(projectClientId, getLayerFromDbRes.data.layer.clientId,this.project.uuid, getLayerFromDbRes.data.layer.uuid)
          console.log('Image sync', imageSyncRes)
          if(!imageSyncRes.success) throw new Error('Cannot sync images: '+ featureSyncRes.message)
        }
        return resolve({success: true, data: {layer:getLayerFromDbRes.data.layer}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/sync error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Réteglista előkészítése a megjelenítés számára. Réteg alap adatainak betöltése a lokális adatbázisból
  * és a cloud-ból. Csak cloud layerekhez clientId generálása.
  */
  async prepareLayerList()
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try{
        let layerList : Array<Layer> = []
        if(this.project.clientId == '' ) throw new Error('No project opened!')

        //Layerek kinyerése az adatbázisból
        let dbLayerList = await this.layerLocalService.getListFromDb(this.project.clientId)
        if(!dbLayerList.success) throw new Error('Cannot query layers from local db!')

        if( (this.project.syncStatus == 'cloud' || this.project.syncStatus == 'synced') && this.appManagerService.isOnline )
        {
          //Layerek kinyerése cloud-ból
          let cloudLayerList = await this.layerCloudService.getListFromCloud(this.project.uuid)
          if(!cloudLayerList.success) throw new Error('Cannot query layers from cloud!')

          for(let i = 0; i < dbLayerList.data.layerList.length; i++) {
            //Ha a db-ben lévő UUID nincs benne a cloudból érkező listában, akkor a projektet a cloud-ból törölték.
            let filteredCloudLayers = cloudLayerList.data.layerList.filter((layer:any) => layer.uuid == dbLayerList.data.layerList[i].uuid)
            if(filteredCloudLayers.length == 0) {
              //A régebben létező, de már nem érvényes cloud uuid-t nullázni kell, így a projekt local lesz, be lehet újra szinkronizálni.
              dbLayerList.data.layerList[i].uuid = ''
              let setUuidRes = await this.layerLocalService.setUuid(dbLayerList.data.layerList[i].clientId, dbLayerList.data.layerList[i].uuid, this.project.clientId)
              if(!setUuidRes) throw new Error('Cannot set uuid '+dbLayerList.data.layerList[i].clientId +' '+ dbLayerList.data.layerList[i].uuid)
            }
            let layerToPush = new Layer()
            layerToPush.attributeSchema = dbLayerList.data.layerList[i].attributeSchema
            layerToPush.clientId = dbLayerList.data.layerList[i].clientId
            layerToPush.createdAt = dbLayerList.data.layerList[i].createdAt
            layerToPush.featureList = dbLayerList.data.layerList[i].featureList
            layerToPush.featureType = dbLayerList.data.layerList[i].featureType
            layerToPush.inputPoints = dbLayerList.data.layerList[i].inputPoints
            layerToPush.isActive = dbLayerList.data.layerList[i].isActive
            layerToPush.isHidden = dbLayerList.data.layerList[i].isHidden
            layerToPush.isInputInProgress = dbLayerList.data.layerList[i].isInputInProgress
            layerToPush.lastModified = dbLayerList.data.layerList[i].lastModified
            layerToPush.name = dbLayerList.data.layerList[i].name
            layerToPush.opacity = 100
            layerToPush.projectUuid = dbLayerList.data.layerList[i].projectUuid
            layerToPush.srs = dbLayerList.data.layerList[i].srs
            layerToPush.uuid = dbLayerList.data.layerList[i].uuid
            layerToPush.zindex = dbLayerList.data.layerList[i].zindex
            layerList.push( layerToPush )
          }

          for(let i = 0; i < cloudLayerList.data.layerList.length; i++)
          {
            //Filter nélkül a már valaha letöltött layerek többször lennének benne a listában
            let filteredList = layerList.filter((layer:any) => layer.uuid == cloudLayerList.data.layerList[i].uuid)
            if(filteredList.length == 0)
            {
              let layer = new Layer()
              layer.name = cloudLayerList.data.layerList[i].name
              layer.uuid = cloudLayerList.data.layerList[i].uuid
              layer.createdAt = cloudLayerList.data.layerList[i].createdAt
              layer.lastModified = cloudLayerList.data.layerList[i].lastModified
              layer.clientId = uuid()
              layer.syncStatus = 'unknown'
              layer.owner = this.user.getId()
              layer.isActive = false
              layer.attributeSchema = cloudLayerList.data.layerList[i].attributeSchema
              layerList.push(layer)
            }
          }
        } else { //Local projekt vagy nincs net, ilyenkor csak az adatbázis van
          layerList = dbLayerList.data.layerList
        }

        //Layer állapotok beállítása
        for(let i = 0; i < layerList.length; i++)
        {
          let syncStatusRes =  await this.getSyncStatus(layerList[i].uuid, layerList[i].clientId, this.project.clientId)
          if(!syncStatusRes.success) throw new Error('Cannot get sync status of layer '+layerList[i].name)
          layerList[i].syncStatus = syncStatusRes.data.syncStatus

          //Ha csak cloudban létezik a layer, kliensen nem, akkor szüksége lesz egy új clientId-re ami alapján el lehet rakni az adatbázisba szükség esetén.
          if(layerList[i].syncStatus == 'cloud') layerList[i].clientId = uuid()

          let getFeatureListRes = await this.featureLocalService.getFeatureList(layerList[i].clientId,this.project.clientId)
          if(!getFeatureListRes.success) throw new Error('Cannot get featurelist from local: '+layerList[i].clientId)
          layerList[i].featureList = getFeatureListRes.data.featureList
          layerList[i].zindex = i
        }

        this.layerList.layerList = layerList
        if(this.layerList.layerList.length > 0) this.layerList.setActive(this.layerList.layerList[this.layerList.layerList.length-1].clientId)
        return resolve({success: true, data: {layerList:layerList}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerService/prepareLayerList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A réteg teljes törlését (cloud + local) elvégző metódus
  */
  async del(uuid:string, clientId:string, projectClientId:string)
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        let getSyncStatusRes = await this.getSyncStatus(uuid, clientId, projectClientId)
        if(!getSyncStatusRes.success) throw new Error('Cannot get sync status: '+ getSyncStatusRes.message)

        if( (getSyncStatusRes.data.syncStatus == 'synced' || getSyncStatusRes.data.syncStatus == 'cloud') && this.appManagerService.isOnline )
        {
          let cloudDelRes = await this.layerCloudService.deleteFromCloud(this.project.uuid, uuid)
          if(!cloudDelRes.success) throw new Error('Cannot delete from cloud: '+cloudDelRes.message)
        }

        if(getSyncStatusRes.data.syncStatus != 'cloud')
        {
          let localDelRes = await this.layerLocalService.deleteFromDb(clientId, projectClientId)
          if(!localDelRes.success) throw new Error('Cannot delete from local: '+localDelRes.message)
        }

        return resolve({success:true, data:{}, message:''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/delete error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

}
