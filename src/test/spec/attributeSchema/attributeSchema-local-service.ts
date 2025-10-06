import { Injectable } from '@angular/core';
import * as uuid from 'uuid/v1'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';
import { User } from '../../../classes/user.class';

interface TestResult { success:boolean, message:string}
@Injectable()
export class AttributeSchemaLocalServiceTest {

  constructor(private attributeSchemaLocalService: AttributeSchemaLocalService, private user: User)
  {

  }

  getTests() : Array<Function>
  {
    let testAttributeSchema : any = {
      createdAt :new Date().toISOString(),
      lastModified: new Date().toISOString(),
      uuid: uuid(),
      name: 'Teszt_sema_attribute',
      owner: this.user.getId(),
      fields: [{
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
    }
 
    return [      
      //Új attribútumséma létrehozása localdb-ben
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          //let getAttrSchemaRes = await this.attributeSchema.getFromDbByUuid(schemaUuid)
          //if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should get attr. schema from db: fail, cannot read attrschema!'})
          let testResult = await this.attributeSchemaLocalService.saveUnexistingToDb(testAttributeSchema.createdAt, testAttributeSchema.lastModified, testAttributeSchema.owner, testAttributeSchema.name, testAttributeSchema.uuid, testAttributeSchema.fields )
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new attributeSchema to attributeSchema db: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.attributeSchema.name != testAttributeSchema.name) return resolve( {success:false, message:'    ...should save new attributeSchema to local db: fail, attributeSchema error: '+testAttributeSchema.name+' != '+ testResult.data.attributeSchema.name})
          testAttributeSchema = testResult.data.attributeSchema
          return resolve( {success:true, message:'    ...should save new attributeSchema to local db: pass'})
        })
      },
      //Lista letöltése local DB-ből
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.listFromDb(testAttributeSchema.owner)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get list from local DB: fail, '+ JSON.stringify(testResult)})
          if(typeof testResult.data.attributeSchemaList != 'object') return resolve( {success:false, message:'    ...should get list from local DB: fail, response attributeSchemaList not an obj. '})
          if(testResult.data.attributeSchemaList.length < 1) return resolve( {success:false, message:'    ...should get list from local DB: fail, response attributeSchemaList empty'})
          return resolve( {success:true, message:'    ...should get list from cloud: pass'})
        })
      },
      //Séma betöltése db-ből
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchema.uuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should get attr. schema from db: fail, '+ JSON.stringify(testResult)})
          if(typeof testResult.data.attributeSchema != 'object') return resolve( {success:false, message:'    ...should get attr. schema from db: fail, response attributeSchema not an obj. '})
          return resolve( {success:true, message:'    ...should get attr. schema from db: pass'})
        })
      },
      //Létezik-e a attribútumséma neve?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.isNameExists(testAttributeSchema.name)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing name: fail, name:'+testAttributeSchema.name})
          return resolve( {success:true, message:'    ...should find existing name: pass'})
        })
      },
      //Nem létező nevű attribútumséma
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.isNameExists(uuid())
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting name: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting name: pass'})
        })
      },
      //Létezik-e a attribútumséma uuid-je?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.isUuidExists(testAttributeSchema.uuid)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing uuid: fail'})
          return resolve( {success:true, message:'    ...should find existing uuid: pass'})
        })
      },
      //Nem létező attribútumséma uuid
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.isUuidExists(uuid())
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting uuid: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting uuid: pass'})
        })
      },
      //Létező attribútumséma módosítása localdb-ben
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchema.uuid)
          if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should get attr. schema from db: fail, cannot read attrschema!'})
          let testResult = await this.attributeSchemaLocalService.updateInDb(testAttributeSchema.createdAt, testAttributeSchema.modified, testAttributeSchema.owner, testAttributeSchema.name, testAttributeSchema.uuid, testAttributeSchema.fields )
          if(!testResult.success) return resolve( {success:false, message:'    ...should save modified attributeSchema to attributeSchema db: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.attributeSchema.name != testAttributeSchema.name) return resolve( {success:false, message:'    ...should save modified attributeSchema to local db: fail, attributeSchema error: '+testAttributeSchema.name+' != '+ testResult.data.attributeSchema.name})
          testAttributeSchema = testResult.data.attributeSchema
          return resolve( {success:true, message:'    ...should save modified attributeSchema to local db: pass'})
        })
      },
      //Létező attribútumséma törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.deleteFromDb(testAttributeSchema.uuid)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing attributeSchema from local: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete existing attributeSchema from local: pass'})
        })
      },
      //Nem létező attribútumséma törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.attributeSchemaLocalService.deleteFromDb(uuid())
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not delete unexisting attributeSchema: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not delete unexisting attributeSchema: pass'})
        })
      }
    ]
  }
}