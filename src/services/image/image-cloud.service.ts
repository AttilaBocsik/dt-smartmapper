//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { config } from '../../config'
import { Storage } from '@ionic/storage';
import { HttpCommunicatorService } from '../http-communicator.service'


@Injectable()
export class ImageCloudService {

  constructor(private httpCommunicatorService:HttpCommunicatorService, private storage:Storage){ }

  /*
  * Img létrehozása cloud-ban
  */
  async create(projectUuid:string,layerUuid:string,  featureGeometryId:string, image:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{ project:{uuid: projectUuid}, layer:{uuid:layerUuid}, feature:{ geometryId: featureGeometryId}, image:image }}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/image-client/new', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('ImageCloudService/create error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /*
  * Img törlése cloud-ból
  */
  async delete(projectUuid:string,layerUuid:string,  featureGeometryId:string, imageUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{ project:{uuid: projectUuid}, layer:{uuid:layerUuid}, feature:{ geometryId: featureGeometryId}, image:{uuid:imageUuid} }}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/image-client/delete', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('ImageCloudService/delete error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  async getImage(projectUuid:string,layerUuid:string,  featureGeometryId:string, imageUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>( async (resolve:Function, reject:Function) => {
      try {
        if( typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' ||  typeof config.HTTP_REQUEST_TIMEOUT !== 'string' ) throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT +  typeof config.HTTP_REQUEST_TIMEOUT )
        let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'),{data:{ project:{uuid: projectUuid}, layer:{uuid:layerUuid}, feature:{ geometryId: featureGeometryId}, image:{uuid:imageUuid} }}, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/image-client/get', Number(config.HTTP_REQUEST_TIMEOUT))
        if(!reqRes.success) return resolve({success: false, data: {}, message: reqRes.message})
        return resolve({success: true, data: reqRes.data, message: ''})
      } catch(ex) {
        //TODO: Log service integration
        console.error('ImageCloudService/getImage error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }
}
