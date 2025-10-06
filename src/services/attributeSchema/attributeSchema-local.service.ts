//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { SQLiteResult } from '../../models/sqlite-result.model'
import { SQLControllerService } from '../../services/sql-controller.service';
import { User } from '../../classes/user.class';
import { Storage } from '@ionic/storage';
import * as uuid from 'uuid'
import { IAttributeSchema } from '../../models/attribute-schema.model';
import { HttpCommunicatorService } from '../http-communicator.service';




@Injectable()
export class AttributeSchemaLocalService {

  /**
  * A kezelt attribútum sémák listája.
  */
  private attributeSchemaList: Array<any> = []

  constructor(private user: User, private sqlControllerService: SQLControllerService) { }

  /*
  * A lokális tárolóba ment olyan attribútumsémát amely ott még nem létezik.
  * Új attribútumséma létrehozása local DB-be.
  */
  async saveUnexistingToDb(createdAt: string, lastModified: string, owner: string, name: string, _uuid: string, fields: any[]): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
          await this.deleteFromDb(uuid)
          let attributeSchema: IAttributeSchema = {
            createdAt: typeof createdAt != 'undefined' ? createdAt : new Date().toISOString(),
            lastModified: typeof lastModified != 'undefined' ? lastModified : new Date().toISOString(),
            owner: typeof owner != 'undefined' ? owner : this.user.getId(),
            name: typeof name != 'undefined' ? name : '',
            uuid: typeof _uuid != 'undefined' ? _uuid : uuid(),
            fields: typeof fields != 'undefined' ? fields : []
          }//Visszatérési változó, az újonnan létrehozott séma
          let fieldsStr = JSON.stringify(attributeSchema.fields)
          let sql = 'INSERT INTO attributeSchemas (name, uuid, lastModified, createdAt, owner,  fields ) VALUES (?,?,?,?,?,?)'
          this.sqlControllerService.db.executeSql(sql, [attributeSchema.name, attributeSchema.uuid, attributeSchema.lastModified, attributeSchema.createdAt, attributeSchema.owner, fieldsStr])
            .then(async (dbRes: SQLiteResult) => {
              return resolve({ success: true, data: { attributeSchema: attributeSchema }, message: '' })
            }, (error: any) => {
              //TODO: Log service integration
              console.error('layerClass/saveUnexistingToDb-executeSql error. Ex:', error)
              return resolve({ success: false, data: {}, message: 'applicationError' })
            })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchema-local.service/saveUnexistingToDb error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /*
  * Létező attribútumséma frissítése a lokális tárolóban.
  */
  async updateInDb(createdAt: string, lastModified: string, owner: string, name: string, uuid: string, fields: any[]): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        if (!await this.isUuidExists(uuid)) return resolve({ success: false, data: {}, message: 'unexistingAttributeSchema' })
        let attributeSchema: IAttributeSchema = {
          createdAt: typeof createdAt != 'undefined' ? createdAt : new Date().toISOString(),
          lastModified: typeof lastModified != 'undefined' ? lastModified : new Date().toISOString(),
          owner: typeof owner != 'undefined' ? owner : this.user.getId(),
          name: typeof name != 'undefined' ? name : '',
          uuid: uuid,
          fields: typeof fields != 'undefined' ? fields : []
        }//Visszatérési változó, az újonnan létrehozott séma
        let fieldsStr = JSON.stringify(attributeSchema.fields)

        let sql = 'UPDATE attributeSchemas SET name=?, lastModified=?, createdAt=?, owner=?, fields=? WHERE uuid=? AND owner=?'
        this.sqlControllerService.db.executeSql(sql, [attributeSchema.name, attributeSchema.lastModified, attributeSchema.createdAt, attributeSchema.owner, fieldsStr, attributeSchema.uuid, this.user.getId()]).then((dbRes: SQLiteResult) => {
          if (dbRes.rowsAffected != 1) return resolve({ success: false, data: {}, message: 'projectNotFound' })
          return resolve({ success: true, data: { attributeSchema: attributeSchema }, message: '' })
        }, (error) => {
          return resolve({ success: false, data: {}, message: error })
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchema-local.service/updateInDb error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /*
  * Létező attribútumsáma törlése a lokális tárolóból UUID alapján.
  */
  async deleteFromDb(uuid: string): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        if (!await this.isUuidExists(uuid)) return resolve({ success: false, data: {}, message: 'unexistingAttributeSchema' })
        this.sqlControllerService.db.executeSql('DELETE FROM attributeSchemas WHERE uuid=? AND owner=?', [uuid, this.user.getId()]).then((dbRes: SQLiteResult) => {
          if (dbRes.rowsAffected != 1) return resolve({ success: false, data: {}, message: 'attributeSchemaNotFound' })
          return resolve({ success: true, data: {}, message: '' })
        }, (error) => {
          console.log('deleteFromDb error:', error)
          return resolve({ success: false, data: {}, message: 'deleteFromDb error:', error })
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchema-local.service/deleteFromDb error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /*
  * Elérhető attribútumsémák listázása a lokális tárolóból.
  */
  async listFromDb(owner: string): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        this.sqlControllerService.db.executeSql('SELECT * FROM attributeSchemas WHERE owner=?', [owner]).then((dbRes: SQLiteResult) => {
          let list: Array<IAttributeSchema> = []
          for (let i = 0; i < dbRes.rows.length; i++) {
            list.push({
              createdAt: dbRes.rows.item(i).createdAt,
              lastModified: dbRes.rows.item(i).lastModified,
              owner: dbRes.rows.item(i).owner,
              name: dbRes.rows.item(i).name,
              uuid: dbRes.rows.item(i).uuid,
              fields: JSON.parse(dbRes.rows.item(i).fields)
            })
          }
          this.attributeSchemaList = list
          return resolve({ success: true, data: { attributeSchemaList: list }, message: '' })
        }, (error) => {
          return resolve({ success: false, data: {}, message: error })
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchema-local.service/listFromDb error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  /*
  * Attribútumséma lekérdezése UUID alapján
  */
  async getFromDbByUuid(uuid: string): Promise<AsyncResponse> {
    return new Promise<AsyncResponse>(async (resolve: Function) => {
      try {
        //let attributeSchema : IAttributeSchema = JSON.parse(`{"fields":[{"inputType":"input","dataType":"string","restrictions":{"mustFill":true,"minLength":2,"maxLength":15},"name":"szovegmezo1","uuid":"f64bf48a-3196-11e8-b467-0ed5f89f718b"},{"inputType":"input","dataType":"number","restrictions":{"mustFill":true,"min":2,"max":15},"name":"szammezo1","uuid":"f64bf48a-3196-11e8-b467-0ed5f89f718c"}],"uuid":"7320d6ea-81da-11e8-adc0-fa7ae01bbebc","lastModified":"2018-06-26T13:47:32.452Z","createdAt":"2018-06-26T13:47:32.451Z","name":"Teszt_sema"}`)
        //return resolve({success:true, data:{attributeSchema:attributeSchema}, message:''})
        this.sqlControllerService.db.executeSql('SELECT * FROM attributeSchemas WHERE uuid=? AND owner=?', [uuid, this.user.getId()]).then((dbRes: SQLiteResult) => {
          if (dbRes.rows.length != 1) return resolve({ success: false, data: {}, message: 'attributeSchemaNotFound' })
          let attributeSchema = dbRes.rows.item(0)
          attributeSchema.fields = JSON.parse(attributeSchema.fields)
          return resolve({ success: true, data: { attributeSchema: attributeSchema }, message: '' })
        }, (error) => {
          return resolve({ success: false, data: {}, message: error })
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('attributeSchema-local.service/getFromDbByUuid error. Ex:', ex)
        return resolve({ success: false, data: {}, message: 'applicationError' })
      }
    })
  }

  //----checkers
  /*
  * Létezik-e az attribútumséma neve?
  */
  async isNameExists(name: string): Promise<boolean> {
    return new Promise<boolean>(async (resolve: Function) => {
      this.sqlControllerService.db.executeSql('SELECT * FROM attributeSchemas WHERE name=? AND owner=?', [name, this.user.getId()]).then((dbRes: SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error: any) => {
        console.log('isNameExists error:', error)
        return resolve(false)
      })
    })
  }

  /*
  * Létezik-e az attribútumséma uuid-je?
  */
  async isUuidExists(uuid: string): Promise<boolean> {
    return new Promise<boolean>(async (resolve: Function) => {
      this.sqlControllerService.db.executeSql('SELECT * FROM attributeSchemas WHERE uuid=? AND owner=?', [uuid, this.user.getId()]).then((dbRes: SQLiteResult) => {
        return resolve(dbRes.rows.length > 0)
      }, (error) => {
        console.log('isClientIdExists error:', error)
        return resolve(false)
      })
    })
  }

}
