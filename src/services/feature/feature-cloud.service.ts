//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { config } from '../../config'
import { Storage } from '@ionic/storage';
import { HttpCommunicatorService } from '../http-communicator.service'
import { SocketHandlerService } from '../socket-handler.service'

@Injectable()
export class FeatureCloudService {

  constructor(private httpCommunicatorService:HttpCommunicatorService,
    private socketHandlerService:SocketHandlerService,
    private storage:Storage){

  }

  /*
  * Feature-ök létrehozása cloud-ban
  */
  async syncUnexisting(projectUuid:string,layerUuid:string,  geojson:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}, geojson:geojson}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/geometry-client/new', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('FeatureCloudService/saveUnexistingToCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Feature-ök módosítása cloud-ban
  */
  async modify( projectUuid:string, layerUuid:string, geojson:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}, geojson:geojson}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/geometry-client/modify', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: reqRes.message})
      } catch(ex) {
        //TODO: Log service integration
        console.error('FeatureCloudService/modify error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Feature-ök letöltése cloud-ból
  */
  async get( projectUuid:string, layerUuid:string, featureUuidList:Array<string>) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}, featureList:featureUuidList}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/geometry-client/get', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('FeatureCloudService/del error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Feature-ök törlése cloud-ban
  */
  async del( projectUuid:string, layerUuid:string, featureUuidList:Array<string>) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:projectUuid}, layer:{uuid:layerUuid}, featureList:featureUuidList}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/geometry-client/delete', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('FeatureCloudService/del error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
