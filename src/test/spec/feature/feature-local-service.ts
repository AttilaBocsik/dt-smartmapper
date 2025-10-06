import { Injectable } from '@angular/core';
import { FeatureLocalService } from '../../../services/feature/feature-local.service'
import { LayerLocalService } from '../../../services/layer/layer-local.service'
import { ProjectLocalService } from '../../../services/project/project-local.service'
import { AttributeSchema } from '../../../classes/attribute-schema.class'
import { AttributeSchemaLocalService } from '../../../services/attributeSchema/attributeSchema-local.service';
import { testGeoJson } from './test-geojson'
import * as uuid from 'uuid/v1'
import { User } from '../../../classes/user.class';


interface TestResult { success:boolean, message:string}
@Injectable()
export class FeatureLocalServiceTest {


  constructor(private featureLocalService:FeatureLocalService,
    private layerLocalService:LayerLocalService,
    private projectLocalService:ProjectLocalService,
    private attributeSchemaLocalService:AttributeSchemaLocalService,
    private user: User)
  {

  }

  getTests() : Array<Function>
  {
    let testProject : any = { uuid: uuid(), clientId: uuid(),  name : uuid()}
    let testLayer : any = { uuid: uuid(), clientId: uuid(), name : uuid(), srs: 'EPSG:4326', featureType:'Polygon'}
    let testFeature : any = { uuid: uuid(), clientId: uuid()}
    let testAttributeSchemaList : Array<any> = []
    let imgUuid =  uuid()

    return [

      //Új projekt és réteg és attribútum séma létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.projectLocalService.saveUnexisting(testProject.name)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new project: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.project.name != testProject.name) return resolve( {success:false, message:'    ...should save new project: fail, project name error: '+testProject.name+' != '+ testResult.data.project.name})
          testProject = testResult.data.project

          let getListResult = await this.attributeSchemaLocalService.listFromDb(this.user.getId())
          if(!getListResult.success) return resolve( {success:false, message:'    ...should get list from local DB: fail, '+ JSON.stringify(getListResult)})
          if(typeof getListResult.data.attributeSchemaList != 'object') return resolve( {success:false, message:'    ...should get list from local DB: fail, response attributeSchemaList not an obj. '})
          for (let i = 0; i < getListResult.data.attributeSchemaList.length; i++) {
            testAttributeSchemaList.push(getListResult.data.attributeSchemaList[i])
          }

          let getAttrSchemaRes = await this.attributeSchemaLocalService.getFromDbByUuid(testAttributeSchemaList[0].uuid)
          if(!getAttrSchemaRes.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, cannot read attrschema!'})
          testResult = await this.layerLocalService.saveUnexisting(testLayer.name, testLayer.featureType, testLayer.srs, testProject.clientId, getAttrSchemaRes.data.attributeSchema)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new layer to local db: fail, '+ JSON.stringify(testResult)})
          if(testResult.data.layer.name != testLayer.name) return resolve( {success:false, message:'    ...should save new layer to local db: fail, layer error: '+testLayer.name+' != '+ testResult.data.layer.name})
          testLayer = testResult.data.layer
          return resolve( {success:true, message:'    ...should save new project & layer: pass'})
        })
      },

      //Új feature létrehozása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.saveUnexisting(testProject.clientId, testLayer.clientId, testGeoJson.features[0])
          if(!testResult.success)  return resolve( {success:false, message:'    ...should save new feature: fail'})
          if(typeof testResult.data.feature != 'object') return resolve( {success:false, message:'     ...should save new feature: fail data.feature type error'})
          if(testResult.data.feature.projectClientId != testProject.clientId) return resolve( {success:false, message:'     ...should save new feature: projectClientId err:'+ testResult.data.feature.projectClientId +' != '+ testProject.clientId})
          if(testResult.data.feature.layerClientId != testLayer.clientId) return resolve( {success:false, message:'     ...should save new feature: layerClientId err:'+ testResult.data.feature.layerClientId +' != '+ testLayer.clientId})
          if(typeof testResult.data.feature.geoJsonFeature != 'object') return resolve( {success:false, message:'     ...should save new feature: fail data.feature.geoJsonFeature type error'})
          if(testResult.data.feature.geoJsonFeature.type.toLowerCase() != 'feature') return resolve( {success:false, message:'     ...should save new feature: testResult.data.feature.geoJsonFeature.type not feature'})
          if(typeof testResult.data.feature.geoJsonFeature.geometry != 'object') return resolve( {success:false, message:'     ...should save new feature: geojson geometry not found'})
          if(typeof testResult.data.feature.geoJsonFeature.geometry.coordinates != 'object') return resolve( {success:false, message:'     ...should save new feature: geojson geometry coordinates not found'})
          if(testResult.data.feature.geoJsonFeature.geometry.coordinates.length != testGeoJson.features[0].geometry.coordinates.length) return resolve( {success:false, message:'     ...should save new feature: geojson geometry coordinates length !='})
          testFeature = testResult.data.feature
          return resolve( {success:true, message:'    ...should save new feature: pass'})
        })
      },

      //Új feature módosítása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.modify(testFeature.clientId, testLayer.clientId, testProject.clientId, testGeoJson.features[2])
          if(!testResult.success)  return resolve( {success:false, message:'    ...should modify feature: fail'})
          if(typeof testResult.data.feature != 'object') return resolve( {success:false, message:'     ..should modify feature: fail data.feature type error'})
          return resolve( {success:true, message:'    ...should modify feature: pass'})
        })
      },

      //syncAction ellenőrzése, nem lehet modify, new kell, hogy legyen.
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getSyncAction(testFeature.clientId, testLayer.clientId, testProject.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get modified feature syncaction: fail'})
          if(testResult.data.syncAction != 'new')  return resolve( {success:false, message:'    ...should get modified feature syncaction: fail, value error'})
          return resolve( {success:true, message:'    ...should get modified feature syncaction: pass'})
        })
      },

      //Egy darab feature lekérdezése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getOne(testFeature.clientId, testLayer.clientId, testProject.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get feature: fail'})
          if(typeof testResult.data.feature != 'object') return resolve( {success:false, message:'     ..should get feature: fail data.feature type error'})
          return resolve( {success:true, message:'    ...should get feature: pass'})
        })
      },

      //Feature lista lekérése réteghez
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getFeatureList(testLayer.clientId, testProject.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get feature list: fail'})
          if(testResult.data.featureList.length < 1)  return resolve( {success:false, message:'    ...should get feature list: fail, ftlist length error'+ JSON.stringify(testResult.data.featureList)})
          return resolve( {success:true, message:'    ...should get feature list: pass'})
        })
      },

      //Feature lista lekérése syncaction szerint
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getFeatureListBySyncAction(testLayer.clientId, testProject.clientId, 'new')
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get feature list by syncaction: fail'})
          if(testResult.data.featureList.length < 1)  return resolve( {success:false, message:'    ...should get feature list  by syncaction: fail, ftlist length error'+ JSON.stringify(testResult.data.featureList)})
          return resolve( {success:true, message:'    ...should get feature list  by syncaction: pass'})
        })
      },

      //Feature keresése egy konkrét rétegben
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.searchInLayer(testLayer.clientId, testProject.clientId, 'er')
          console.log('search res:', testResult)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should search feature in a layer: fail'})
          if(testResult.data.featureList.length < 1)  return resolve( {success:false, message:'    ...should search feature in a layer: fail, ftlist length error'+ JSON.stringify(testResult.data.featureList)})
          return resolve( {success:true, message:'    ...should search feature in a layer: pass'})
        })
      },

      //Feature keresése egy konkrét rétegben, nem létező str
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.searchInLayer(testLayer.clientId, testProject.clientId, uuid())
          console.log('search res:', testResult)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should not find feature in a layer: fail'})
          if(testResult.data.featureList.length > 0)  return resolve( {success:false, message:'    ...should not find feature in a layer: fail, ftlist length error'+ JSON.stringify(testResult.data.featureList)})
          return resolve( {success:true, message:'    ...should not find feature in a layer: pass'})
        })
      },

    /*  //SyncAction módosítása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.setSyncAction(testFeature.clientId, testLayer.clientId, testProject.clientId, 'delete')
          console.log('modify res:',testResult )
          if(!testResult.success)  return resolve( {success:false, message:'    ...should set feature syncaction: fail'})
          return resolve( {success:true, message:'    ...should set feature syncaction: pass'})
        })
      },

      //syncAction lekérés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.getSyncAction(testFeature.clientId, testLayer.clientId, testProject.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should get feature syncaction: fail'})
          if(testResult.data.syncAction != 'delete')  return resolve( {success:false, message:'    ...should get feature syncaction: fail, value error'})
          return resolve( {success:true, message:'    ...should get feature syncaction: pass'})
        })
      },
*/
      //Feature törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.deleteFromDb([testFeature.clientId], testLayer.clientId, testProject.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should delete feature: fail'})
          return resolve( {success:true, message:'    ...should delete feature: pass'})
        })
      },

      //Feature törlés (egész réteg)
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.featureLocalService.deleteFromDbByLayer(testProject.clientId, testLayer.clientId)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should delete layer feature: fail'})
          return resolve( {success:true, message:'    ...should delete layer feature: pass'})
        })
      },

      //Projekt & réteg törlése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.layerLocalService.deleteFromDb(testLayer.clientId, testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing layer from local: fail, '+JSON.stringify(testResult)})

          testResult = await this.projectLocalService.deleteFromDb(testProject.clientId)
          if(!testResult.success) return resolve( {success:false, message:'    ...should delete existing project from local: fail, '+JSON.stringify(testResult)})

          return resolve( {success:true, message:'    ...should delete existing project from local: pass'})
        })
      },
    ]
  }
}
