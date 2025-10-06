//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { config } from '../../config'
import { Storage } from '@ionic/storage';
import { HttpCommunicatorService } from '../http-communicator.service'

@Injectable()
export class AttributeSchemaCloudService {

    constructor(private httpCommunicatorService: HttpCommunicatorService,
        private storage: Storage) {

    }
    /*
    * Attribútumsémák lekérdezése a felhőből
    */
    async getListFromCloud(): Promise<AsyncResponse> 
    {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                if (typeof config.ACCOUNT_MANAGER_HOST !== 'string' || typeof config.ACCOUNT_MANAGER_PORT !== 'string' || typeof config.HTTP_REQUEST_TIMEOUT !== 'string') throw Error('Config error, missing config!' + typeof config.ACCOUNT_MANAGER_HOST + typeof config.ACCOUNT_MANAGER_PORT + typeof config.HTTP_REQUEST_TIMEOUT)
                let reqRes = await this.httpCommunicatorService.authorizedRequest('POST', await this.storage.get('sessionId'), { data: {} }, config.SMARTMAPPER_BACKEND_HOST, Number(config.SMARTMAPPER_BACKEND_PORT), '/attribute-schema-client/list', Number(config.HTTP_REQUEST_TIMEOUT))
                if (!reqRes.success) return resolve({ success: false, data: {}, message: reqRes.message })
                return resolve({ success: true, data: { attributeSchemaList: reqRes.data.attributeSchemaList }, message: reqRes.message })
            } catch (ex) {
                //TODO: Log service integration
                console.error('attributeSchemaCloudService/getListFromCloud error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }
}