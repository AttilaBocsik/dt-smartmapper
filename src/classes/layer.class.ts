import { Injectable } from '@angular/core';

@Injectable()
export class Layer {

  /*
  * A réteg neve
  */
  public name: string = ''

  /*
  * A cloudban létrejövő uuid, ezzel azonosítható a réteg a felhőben. Új rétegnél üres string, első szinkronizáláskor kapja meg a szervertől az uuid-t.
  */
  public uuid: string = ''

  /*
  * Az alkalmazásban és a local db-ben ez az uuid azonosítja a réteget. Létrehozáskor vagy első letöltéskor kapja meg.
  */
  public clientId: string

  /*
  * A réteghez tartozó user uuid-je
  */
  public owner: string

  /*
  * A réteghez tartozó project uuid-je
  */
  public projectUuid: string

  /*
  * A rétegben lévő geometriák típus (Point, LineString, Polygon)
  */
  public featureType: string

  /*
  * A réteg vetületének EPSG kódja. Egyelőre EPSG:3857, EPSG:4326 vagy EPSG:23700 lehet.
  */
  public srs: string

  /*
  * Utolsó módosítás dátuma
  */
  public lastModified: string

  /*
  * A cloudban történő létrehozás dátuma
  */
  public createdAt: string

  /*
  * Attribútum séma, ez alapján kezelhetők a leíróadatok. Locadb-ben JSON stringként tárolódik.
  */
  public attributeSchema: any = {
    fields: []
  }

  /*
  * Itt adható meg, hogy a réteg aktuálisan szerkeszthető-e a térképen, vagy zárolt, nem módosítható.
  */
  public isActive : boolean = false //TODO: Ezt nem kell db-ben menteni!

  /*
  * Elrejtett, vagy megjelenített-e a réteg
  */
  public isHidden : boolean = false //TODO: Ezt nem kell db-ben menteni!

  /*
  * A réteg Z-indexe, vagyis azt mutatja meg, hogy hanyadikként jelenik meg. (A megjelenítési sorrendhez szükséges)
  */
  public zindex: number = 0 //TODO: Ezt nem kell db-ben menteni!

  /*
  * A réteg átlátszóságának állítására használatos
  */
  public opacity: number = 0

  /*
  * A réteg szinkron státusza
  */
  public syncStatus: string = ''

  /*
  * Feature lista
  */
  public featureList: Array<any> = []

  /**
  * inputok tárolása kezelő
  */
  public inputPoints : Array< any > = []

  /**
  * inputok tárolása kezelő
  */
  public isInputInProgress : boolean = false

  constructor()
  {

  }

  removeFeatures(featureClientIdList:Array<string>)
  {
    this.featureList = this.featureList.filter((feature: any) => featureClientIdList.indexOf(feature.properties.clientId) < 0)
  }

  getFeatureByClientId(clientId:string)
  {
    let fts = this.featureList.filter((feature: any) => feature.properties.clientId == clientId)
    if(fts.length == 1) return fts[0]
    return -1
  }

  addFeatures(features: Array<any>)
  {
    for(let i = 0; i < features.length; i++) this.featureList.push(features[i])
  }
  //Getters&setters
  getName() { return this.name }
  getUuid() { return this.uuid }
  getProjectUuid() { return this.projectUuid}

}
