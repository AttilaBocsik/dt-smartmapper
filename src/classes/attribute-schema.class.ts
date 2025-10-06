import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { HttpCommunicatorService } from '../services/http-communicator.service'
import { SQLControllerService } from '../services/sql-controller.service';
import { Storage } from '@ionic/storage';
import { User } from './user.class';
import { AttributeSchemaCloudService } from '../services/attributeSchema/attributeSchema-cloud.service';
import { AttributeSchemaLocalService } from '../services/attributeSchema/attributeSchema-local.service';

@Injectable()
export class AttributeSchema {

  constructor(private httpCommunicatorService: HttpCommunicatorService,
    private storage: Storage,
    private user: User,
    private sqlController: SQLControllerService,
    private attributeSchemaCloudService: AttributeSchemaCloudService,
    private attributeSchemaLocalService: AttributeSchemaLocalService) { }

  /*
  * A funkció lekéri a cloud-ból az attribútumsémákat.
  * Letöltés után összehasonlítja a listát a lokális adatbázisban lévővel.
  * Amennyiben a cloudból származó lista tartalmaz olyan element, ami a lokális tárolóban nincs, akkor létrehozza azt a lokális tárolóban.
  * Amennyiben a lokális tárolóban van olyan elem, amely a cloudból származóban nincs, a lokális tárolóból törli azt.
  */
  async refreshLocalSchemaListFromCloud() {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        let cloudAttributeSchemaList: Array<any> = []
        let dbAttributeSchemaUuidList: Array<any> = []
        let cloudRes = await this.attributeSchemaCloudService.getListFromCloud()
        if (!cloudRes.success) return resolve({ success: false, data: {}, message: '    ...should get list from cloud: fail, ' + JSON.stringify(cloudRes) })
        let listLength = cloudRes.data.attributeSchemaList.length
        if (listLength > 0) {
          for (let i = 0; i < listLength; i++) {
            cloudAttributeSchemaList.push(cloudRes.data.attributeSchemaList[i])
          }
          for (let i = 0; i < cloudAttributeSchemaList.length; i++) {
            if (!await this.attributeSchemaLocalService.isUuidExists(cloudAttributeSchemaList[i].uuid)) {
              let localRs = await this.attributeSchemaLocalService.saveUnexistingToDb(
                cloudAttributeSchemaList[i].createdAt,
                cloudAttributeSchemaList[i].lastModified,
                cloudAttributeSchemaList[i].owner,
                cloudAttributeSchemaList[i].name,
                cloudAttributeSchemaList[i].uuid,
                cloudAttributeSchemaList[i].fields
              )
              if (!localRs.success) throw new Error('Cannot save from local DB: ' + localRs.message)
            }
          }
        }
        let dbRes = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
        if (!dbRes.success) return resolve({ success: false, data: {}, message: '    ...should get list from local DB: fail, ' + JSON.stringify(cloudRes) })
        dbRes.data.attributeSchemaList.forEach(element => { dbAttributeSchemaUuidList.push(element.uuid) })
        if (dbAttributeSchemaUuidList.length > cloudAttributeSchemaList.length) {
          const same = dbAttributeSchemaUuidList.filter(dbUuid => cloudAttributeSchemaList.some(cloud => cloud.uuid == dbUuid))
          for (let k = 0; k < same.length; k++) {
            this.remove(dbAttributeSchemaUuidList, same[k])
          }
          dbAttributeSchemaUuidList.forEach(async (item) => {
            let delRes = await this.attributeSchemaLocalService.deleteFromDb(item)
            if(!delRes.success) return resolve({success: false, data: {}, message: '    ...should delete Attribute Schema from local DB: fail, '+ JSON.stringify(delRes)})
          })
        }
        //console.log('Local attribute schema', await this.attributeSchemaLocalService.listFromDb(this.user.getId()))
        return resolve({ success: true, data: {}, message: '' })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchemaClass/refreshLocalSchemaListFromCloud error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  remove(array, element) {
    const index = array.indexOf(element);

    if (index !== -1) {
      array.splice(index, 1);
    }
  }
}
