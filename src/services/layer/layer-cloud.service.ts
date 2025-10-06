//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { config } from '../../config'
import { Storage } from '@ionic/storage';
import { HttpCommunicatorService } from '../http-communicator.service'
import { SocketHandlerService } from '../socket-handler.service'

@Injectable()
export class LayerCloudService {

  constructor(private httpCommunicatorService:HttpCommunicatorService, private storage:Storage){ }

  /*
  * Réteg létrehozása cloud-ban
  */
  async syncUnexisting(projectUuid:string, name:string, srs:string, featureType:string, attributeSchemaUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{name:name, srs:srs, featureType:featureType, attributeSchemaUuid:attributeSchemaUuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/layer-client/new', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('layerClass/saveUnexistingToCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Feature uuid listázás cloudból
  */
  async getUuidList(projectUuid:string,layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/layer-client/ftlist', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('FeatureCloudService/saveUnexistingToCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Réteg adatok letöltése cloud-ból
  */
  async getFromCloud(uuid:string, projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:uuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/layer-client/get', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: {layer: reqRes.data.layer}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Réteg név módosítása cloud-ban
  */
  async setNameInCloud(uuid:string, name:string, projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
      //  if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
      //  let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:uuid, name:name}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/changename', Number(config.HTTP_REQUEST_TIMEOUT))
      //  if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Réteg törlése cloud-ból
  */
  async deleteFromCloud(projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/layer-client/delete', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: {}, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('layerClass/deleteFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * A projekthez tartozó rétegek listájának lekérdezése cloudból projekt uuid alapján
  */
  async getListFromCloud(projectUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/layer-client/list', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('layerListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
