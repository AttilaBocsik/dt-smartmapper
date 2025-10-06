import { Injectable } from '@angular/core';
import * as uuid from 'uuid/v1'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';
import { AttributeSchemaCloudService } from '../../../services/attributeSchema/attributeSchema-cloud.service';
import { User } from '../../../classes/user.class';


interface TestResult { success:boolean, message:string}
@Injectable()
export class AttributeSchemaCloudServiceTest {

  public attriSchemaUuid: string = ''
  constructor(private attributeSchemaLocalService: AttributeSchemaLocalService,
    private attributeSchemaCloudService: AttributeSchemaCloudService,
    private user: User)
  {

  }

  getTests() : Array<Function>
  {
    return [      
      //Lista letöltése cloud-ból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaCloudService.getListFromCloud()
          if(!testResult.success) return resolve( {success:false, message:'    ...should get list from cloud: fail, '+ JSON.stringify(testResult)})
          if(typeof testResult.data.attributeSchemaList != 'object') return resolve( {success:false, message:'    ...should get list from cloud: fail, response attributeSchemaList not an obj. '})
          if(testResult.data.attributeSchemaList.length < 1) return resolve( {success:false, message:'    ...should get list from cloud: fail, response attributeSchemaList empty'})
          return resolve( {success:true, message:'    ...should get list from cloud: pass'})
        })
      }
    ]
  }
}