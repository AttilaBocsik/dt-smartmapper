import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { IProject } from '../models/project.model'


@Injectable()

export class Project implements IProject {

  /**
  * A projekt neve
  */
  public name: string = ''

  /**
  * A projekt uuid-je. Ez létrehozáskor üres string, az első szinkronizálás alkalmával kapja meg a szervertől. (UUID)
  */
  public uuid: string  = ''

  /**
  * Az alkalmazás a clientId alapján kezeli a projekteket. Ez egy uuid, létrehozáskor vagy még le nem szinkronizálkt projektek letöltésekor kerül hozzárendelésre lokálisan.
  */
  public clientId: string  = ''

  /**
  * A projekt utolsó módosításának dátuma. IsoDate formátumú string.
  */
  public lastModified: string  = ''

  /**
  * A projekt létrehozásának (cloud-ban) dátuma. IsoDate formátumú string.
  */
  public createdAt: string  = ''

  /**
  * A projekt létrehozásának (kliensen) dátuma. IsoDate formátumú string.
  */
  public clientDate: string  = ''

  /**
  * A projekt tulajdonosának userUuid-je. user.getId()-vel kérhető.
  */
  public owner: string = ''

  /**
  * A teendő ami a következő szinkronizáláskor a projekttel szükséges. Pl. new -> létrehozás, modify -> változások feltöltésre, delete -> törlés cloudból.
  */
  public syncAction: string = ''

  /**
  * A projekt szinkron státusza
  */
  public syncStatus : string = ''

  /**
  * Üzenet szinkronizálás közben.
  */
  public syncMessage : string = 'Szinkronizálás...'

  constructor()
  {

  }

  /**
  * A projekt bezárását, adattagok visszaállítását elvégző metódus.
  */
  async close()
  {
    return new Promise<AsyncResponse>( async (resolve:Function)=>{
      try{
        this.name = ''
        this.uuid = ''
        this.lastModified = ''
        this.createdAt = ''
        this.clientId = ''
        this.clientDate = ''
        this.owner = ''
        this.syncAction = ''
        this.syncStatus = ''
        return resolve({success:true, data:{}, message:''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('projectClass/close error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }





  //Getters&setters
  getName() { return this.name }
}
