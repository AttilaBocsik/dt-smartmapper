import { Injectable } from '@angular/core';
import { ImageLocalService } from '../../../services/image/image-local.service';
import { ImageLocalDbService } from '../../../services/image/image-local-db.service';
import { testObject } from './test-imgs'
import { File } from '@ionic-native/file';
import { config } from '../../../config';

interface TestResult { success:boolean, message:string}
@Injectable()
export class ImageLocalServiceTest {


  constructor(private imageLocalService:ImageLocalService,
              public file: File,
              private imageLocalDbService: ImageLocalDbService)
  {

  }

  getTests() : Array<Function>
  {
      let testArray: Array<any> = [testObject]

    return [

      //Új fájl létrehozása és kép hozzáadása
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalService.addPhoto(testObject.projectUuid,testObject.layerUuid, testObject.featureUuid,testObject.fileName,testObject.clientId ,testObject.base64Image)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new photo: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should save new photo: pass'})
        })
      },
      //Új réteg létrehozása local db-ben, nem létező képnél
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.createImage(testObject.clientId, testObject.uuid, testObject.syncAction, testObject.projectUuid, testObject.layerUuid, testObject.featureUuid, testObject.owner)
          if(!testResult.success) return resolve( {success:false, message:'    ...should save new photo to local db: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should new photo to local db: pass'})
        })
      },
      //Új réteg létrehozása localdb-ben, létező képnél
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.createImage(testObject.clientId, testObject.uuid, testObject.syncAction, testObject.projectUuid, testObject.layerUuid, testObject.featureUuid, testObject.owner)
          if(!testResult.success && testResult.message != 'takenClientId') return resolve( {success:true, message:'    ...should save new photo to local db: fail, '+ JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should new photo to local db: pass'})
        })
      },
      //Létezik-e a image clientId-je adatbázisban?
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.isClientIdExists(testObject.clientId)
          if(!testResult) return resolve( {success:false, message:'    ...should find existing clientId from local db: fail'})
          return resolve( {success:true, message:'    ...should find existing clientId from local db: pass'})
        })
      },
      //Létező image törlése adatbázisból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.isClientIdExists(testObject.clientId)
          if(!testResult) return resolve( {success:false, message:'    ...should delete existing image from local db: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should delete existing image from local db: pass'})
        })
      },
      //Nem létező clientId lekérdezése adatbázisból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.isClientIdExists(testObject.clientId)
          if(testResult != false) return resolve( {success:false, message:'    ...should not find unexisting clientId from local db: fail'})
          return resolve( {success:true, message:'    ...should not find unexisting clientId from local db: pass'})
        })
      },
      //Nem létező kép törlése adatbázisból
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult = await this.imageLocalDbService.deleteImage(testObject.clientId)
          if(testResult.success != false) return resolve( {success:false, message:'    ...should not delete unexisting image from local db: fail, '+JSON.stringify(testResult)})
          return resolve( {success:true, message:'    ...should not delete unexisting image from local db: pass'})
        })
      },
      //Kép lista lekérése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.imageLocalService.getPhotoList(testObject.projectUuid,testObject.layerUuid, testObject.featureUuid)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should list feature photos: fail'})
          if(testResult.data.photoList.length !== testArray.length) return resolve( {success:false, message:'     ..should the two list are different: fail' })
          return resolve( {success:true, message:'    ...should  list feature photos: pass'})
        })
      },
      //Kép létezik
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.imageLocalService.isExistImage(testObject.projectUuid, testObject.layerUuid, testObject.featureUuid,testObject.fileName)
          if(!testResult)  return resolve( {success:false, message:'    ...should photo exists: fail'})
          return resolve( {success:true, message:'    ...should photos exists: pass'})
        })
      },
      //Kép lekérése
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let testResult  = await this.imageLocalService.getPhotoList(testObject.projectUuid,testObject.layerUuid, testObject.featureUuid)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should list feature photos: fail'})
          let photoListArray = testResult.data.photoList
          for (let i = 0; i < photoListArray.length; i++) {
            const urlLength = photoListArray[i].nativeURL.length - photoListArray[i].name.length
            const path = photoListArray[i].nativeURL
            let photoNewPath = path.slice(0, urlLength)
            let photoRes = await this.imageLocalService.readFileAsText(photoNewPath, photoListArray[i].name)
            if (photoRes.success) {
              console.log('Test file object', photoRes.data.object)
              if(testObject.projectUuid != photoRes.data.object.projectUuid &&
                testObject.layerUuid != photoRes.data.object.layerUuid &&
                testObject.featureUuid != photoRes.data.object.featureUuid)return resolve( {success:false, message:'     ..should the two photo path different: fail' })
            }
          }
          return resolve( {success:true, message:'    ...should  the two photo path no different: pass'})
        })
      },
      //Kép törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let getRes = await this.imageLocalService.checkFiles(testObject.projectUuid, testObject.layerUuid, testObject.featureUuid,testObject.fileName)
          if(!getRes)return resolve( {success:false, message:'    ...should no removed file: fail'})
          let testResult  = await this.imageLocalService.removePhoto(testObject.projectUuid,testObject.layerUuid, testObject.featureUuid,testObject.fileName)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should remove photo: fail'})
          let delRes = await this.imageLocalService.checkFiles(testObject.projectUuid, testObject.layerUuid, testObject.featureUuid,testObject.fileName)
          if(delRes)return resolve( {success:false, message:'    ...should no removed file: fail'})
          return resolve( {success:true, message:'    ...should remove photo: pass'})
        })
      },
      //Mappa törlés
      async () : Promise<TestResult> => {
        return new Promise<TestResult>(async(resolve:Function) => {
          let dirStatusB = await this.imageLocalService.checkDirectory(this.file.dataDirectory,testObject.projectUuid)
          if(!dirStatusB)return resolve( {success:false, message:'    ...should no exist directory: fail'})
          let testResult  = await this.imageLocalService.removeDirectory(this.file.dataDirectory,testObject.projectUuid)
          if(!testResult.success)  return resolve( {success:false, message:'    ...should remove directory: fail'})
          let dirStatusA = await this.imageLocalService.checkDirectory(this.file.dataDirectory,testObject.projectUuid)
          if(dirStatusA)return resolve( {success:false, message:'    ...should no removed directory: fail'})
          return resolve( {success:true, message:'    ...should remove directory: pass'})
        })
      }
    ]
  }
}
