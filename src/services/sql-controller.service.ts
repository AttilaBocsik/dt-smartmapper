import { Injectable } from '@angular/core';
import { SQLite, SQLiteObject } from '@ionic-native/sqlite';
import { config } from '../config/index';

@Injectable()
export class SQLControllerService {
  public db: SQLiteObject = null

  constructor(private sqlite: SQLite)
  {

  }

  connectToDb()
  {
    this.sqlite = new SQLite()
    this.sqlite.create({ name: config.DATABASE_NAME, location: 'default' }).then((db: SQLiteObject) => {
      this.db = db
      /*db.executeSql('DROP TABLE IF EXISTS projects', [])
        .then(res => console.log('Drop projects table: ', res))
        .catch(ex => console.log('Drop projects table error: ', ex))
      db.executeSql('DROP TABLE IF EXISTS layers', [])
        .then(res => console.log('Drop layers table: ', res))
        .catch(ex => console.log('Drop layers table error: ', ex))
      db.executeSql('DROP TABLE IF EXISTS features', [])
        .then(res => console.log('Drop features table: ', res))
        .catch(ex => console.log('Drop features table error: ', ex))
      db.executeSql('DROP TABLE IF EXISTS attributeSchemas', [])
        .then(res => console.log('Drop attributeSchemas table: ', res))
        .catch(ex => console.log('Drop attributeSchemas table error: ', ex))
      db.executeSql('DROP TABLE IF EXISTS images', [])
        .then(res => console.log('Drop images table: ', res))
        .catch(ex => console.log('Drop images table error: ', ex))*/

      let sqlProjects = 'CREATE TABLE IF NOT EXISTS projects (' +
        'name VARCHAR(50),' +
        'uuid VARCHAR(50),' +
        'clientId VARCHAR(50) PRIMARY KEY,' +
        'lastModified VARCHAR(50),' +
        'createdAt VARCHAR(50),' +
        'clientDate VARCHAR(50),' +
        'owner VARCHAR(50),' +
        'syncAction VARCHAR(50)' +
        ')'
      db.executeSql(sqlProjects, [])
        .then(res => { console.log('Executed SQL Create projects Table: ', res)} )
        .catch(ex => { console.log('Executed SQL Create projects Table error: ', ex)} )

      let sqlLayers = 'CREATE TABLE IF NOT EXISTS layers (' +
        'name VARCHAR(50),' +
        'uuid VARCHAR(50),' +
        'owner VARCHAR(50),' +
        'projectUuid VARCHAR(50),' +
        'clientId VARCHAR(50) PRIMARY KEY,' +
        'featureType VARCHAR(50),' +
        'srs VARCHAR(50),' +
        'lastModified VARCHAR(50),' +
        'createdAt VARCHAR(50),' +
        'attributeSchema TEXT,' +
        'opacity INTEGER' +
        ')'
      db.executeSql(sqlLayers, [])
        .then(res =>  { console.log('Executed SQL Create layers Table: ', res) })
        .catch(ex =>  { console.log('Executed SQL Create layers Table error: ', ex) })

      db.executeSql('CREATE TABLE IF NOT EXISTS features (uuid VARCHAR(50), clientId VARCHAR(50) PRIMARY KEY, owner VARCHAR(50), projectClientId VARCHAR(50), layerClientId VARCHAR(50), geoJsonFeature TEXT, syncAction VARCHAR(50), images TEXT, attrSearchText TEXT )', [])
        .then(res =>  { console.log('Executed SQL Create features Table: ', res) })
        .catch(ex =>  { console.log('Executed SQL Create features Table error: ', ex) })

        let sqlAttributeSch = 'CREATE TABLE IF NOT EXISTS attributeSchemas (' +
        'name VARCHAR(50),' +
        'uuid VARCHAR(50) PRIMARY KEY,' +
        'lastModified VARCHAR(50),' +
        'createdAt VARCHAR(50),' +
        'owner VARCHAR(50),' +
        'fields TEXT' +
        ')'
      db.executeSql(sqlAttributeSch, [])
        .then(res => { console.log('Executed SQL Create attributeSchemas Table: ', res) })
        .catch(ex => { console.log('Executed SQL Create attributeSchemas Table error: ', ex) })

        let sqlImages = 'CREATE TABLE IF NOT EXISTS images (' +
        'clientId VARCHAR(50) PRIMARY KEY,' +
        'uuid VARCHAR(50),' +
        'syncAction VARCHAR(20),' +
        'projectClientId VARCHAR(50),' +
        'layerClientId VARCHAR(50),' +
        'featureClientId VARCHAR(50),' +
        'owner VARCHAR(50)' +
        ')'
      db.executeSql(sqlImages, [])
        .then(res => { console.log('Executed SQL Create images Table: ', res) })
        .catch(ex => { console.log('Executed SQL Create images Table error: ', ex) })

    }).catch(ex => console.log('connectToDb error: ', ex))
  }

}
