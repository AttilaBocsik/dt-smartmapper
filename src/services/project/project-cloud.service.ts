//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { IProject } from '../../models/project.model'
import { HttpCommunicatorService } from '../http-communicator.service'
import * as uuid from 'uuid';
import { config } from '../../config'
import { Storage } from '@ionic/storage';

@Injectable()
export class ProjectCloudService {

  constructor(private httpCommunicatorService:HttpCommunicatorService, private storage:Storage){ }

  /**
  * Új projekt  létrehozása cloud-ban
  */
  async syncUnexisting(name:string, clientDate:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{name:name, clientDate:new Date().toISOString()}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/new', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Projekt név módosítása cloud-ban
  */
  async setNameInCloud(uuid:string, name:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:uuid, name:name}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/changename', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Projekt adatok letöltése cloud-ból
  */
  async getFromCloud(uuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:uuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/get', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Projekt törlése cloud-ból
  */
  async deleteFromCloud(uuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{project:{uuid:uuid}}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/delete', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/deleteFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Projektek lekérdezése a felhőből
  */
  async getListFromCloud() : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{}}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/project-client/list', Number(config.HTTP_REQUEST_TIMEOUT))
        if(reqRes.success == true) {
          return resolve({success: true, data: reqRes.data, message: ''})
        }
        return resolve({success: false, data: {}, message: reqRes.message})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectListClass/getListFromCloud error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Projekthez tartozó réteglista lekérése cloud-ból
  */
  async getLayerListFromCloud() : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {

      } catch(ex) {
        //TODO: Log service integration
      }
    })
  }
}
