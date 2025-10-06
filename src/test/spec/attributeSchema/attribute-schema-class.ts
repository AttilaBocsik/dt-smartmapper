import { Injectable } from '@angular/core';
import * as uuid from 'uuid/v1'
import { User } from '../../../classes/user.class';
import { AttributeSchema } from '../../../classes/attribute-schema.class';
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';

interface TestResult { success:boolean, message:string}
@Injectable()
export class AttributeSchemaClassTest {

  public attriSchemaUuid: string = ''
  constructor(private attributeSchema: AttributeSchema, 
    private user: User,
    private attributeSchemaLocalService: AttributeSchemaLocalService)
  {

  }

  getTests() : Array<Function>
  {
    let testAttributeSchema :any = {}
    let schemaCreatedAt = new Date().toISOString()
    let schemaLastModified = new Date().toISOString()
    let schemaUuid = uuid()
    let schemaName = 'Teszt_sema_sync'
    let schemaOwner = this.user.getId()
    let schemaFields: any[] = [{
              inputType:'input',
              dataType:'string',
              restrictions:{
                              mustFill:true,
                              minLength:2,
                              maxLength:15
                            },
              name:'szovegmezo1',
              uuid:'f64bf48a-3196-11e8-b467-0ed5f89f718b'
            },
            { inputType:'input',
              dataType:'number',
              restrictions:{
                              mustFill:true,
                              min:2,
                              max:15
                            },
              name:'szammezo1',
              uuid:'f64bf48a-3196-11e8-b467-0ed5f89f718c'
            }]
  
    return [      
      //Új teszt attribútumséma létrehozása localdb-ben.
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let newTestResult = await this.attributeSchemaLocalService.saveUnexistingToDb(schemaCreatedAt, schemaLastModified, schemaOwner, schemaName, schemaUuid, schemaFields )
          if(!newTestResult.success) return resolve( {success:false, message:'    ...should save new attributeSchema to attributeSchemas Table: fail, '+ JSON.stringify(newTestResult)})
          return resolve( {success:true, message:'    ...should save new attributeSchema to attributeSchemas Table: pass'})
        })
      },
      //Összehasonlítás cloud és lokál db között, majd törlés lokálból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let syncTestResult = await this.attributeSchema.refreshLocalSchemaListFromCloud()
          if(!syncTestResult.success) return resolve( {success:false, message:'    ...should load attributeSchema list form cloud and delete local DB: fail, '+ JSON.stringify(syncTestResult)})
          return resolve( {success:true, message:'    ...should load attributeSchema list form cloud and delete local DB: pass'})
        })
      }
    ]
  }
}
