import { Injectable } from '@angular/core';
import { Layer } from './layer.class';
import { ILayer } from '../models/layer.model';

@Injectable()
export class LayerList {

  /**
  * A kezelt rétegek listája.
  */
  public layerList : Array<Layer> = []

  constructor()
  {

  }

  setActive(clientId:string)
  {
    let filteredList = this.layerList.filter((layer:Layer) =>   (layer.syncStatus == 'local' || layer.syncStatus == 'synced') && layer.clientId == clientId)
    if(filteredList.length == 1)
    {
      for(let i = 0; i < this.layerList.length; i++)
      {
        if(this.layerList[i].clientId == clientId) {
          this.layerList[i].isActive = true
        } else {
          if(this.layerList[i].clientId != clientId) this.layerList[i].isActive = false
        }
      }

      filteredList = this.layerList.filter((layer:Layer) => layer.isActive == true)

      if(filteredList.length != 1 && this.layerList.length > 0) {
        for(let i = 0; i < this.layerList.length; i++)
        {
          this.layerList[i].isActive = false
        }
        filteredList[0].isActive = true
      }
    }
    //console.log('Active layer: ', this.getActive())
  }

  getActive() : Layer
  {
    let filteredList = this.layerList.filter((layer:Layer) => layer.isActive == true && (layer.syncStatus == 'synced' || layer.syncStatus == 'local'))

    if(filteredList.length == 1) {
      return filteredList[0]
    } else {
      return this.provideActive()
    }

  }

  getByClientId(clientId:string) : Layer
  {
    let filteredList = this.layerList.filter((layer:Layer) => layer.clientId == clientId)
    if(filteredList.length >0 ) return filteredList[0]
    return new Layer()
  }

  provideActive()
  {
    if(this.layerList.length > 0) {
      let filteredList =  this.layerList.filter((layer:Layer) => layer.syncStatus == 'local' || layer.syncStatus == 'synced')

      if(filteredList.length > 0)
      {
        for(let i = 0; i < this.layerList.length; i++) this.layerList[i].isActive = false

        filteredList[filteredList.length-1].isActive = true

        return filteredList[filteredList.length-1]
      }
    }
    return new Layer()
  }

  removeLayer(clientId:string)
  {
    let deletedZIndex = 0
    for(let i = 0; i < this.layerList.length; i++)
    {
      if(this.layerList[i].clientId == clientId) {
        deletedZIndex = this.layerList[i].zindex
        this.layerList.splice(i, 1)
      }
    }

    for(let i = deletedZIndex; i < this.layerList.length; i++) if(this.layerList[i].zindex > 0) this.layerList[i].zindex--
    this.getActive()
  }

  addLayer(layerData: any /*ILayer*/)
  {
    let newLayer = new Layer()

    newLayer.attributeSchema = layerData.attributeSchema
    newLayer.clientId = layerData.clientId
    newLayer.createdAt = layerData.createdAt
    newLayer.featureType = layerData.featureType
    newLayer.lastModified = layerData.lastModified
    newLayer.name = layerData.name
    newLayer.opacity = 100
    newLayer.projectUuid = layerData.projectUuid
    newLayer.srs = layerData.srs
    newLayer.uuid = layerData.uuid
    newLayer.syncStatus = layerData.syncStatus
    newLayer.zindex = this.layerList.length
    this.layerList.push(newLayer)
    this.getActive()
  }

  increaseZIndex(layerClientId:string)
  {
    for(let i = 0; i < this.layerList.length; i++)
    {
      if(this.layerList[i].clientId == layerClientId &&  i > 0)
      {
        this.layerList[i].zindex++
        this.layerList[i-1].zindex--
      }
    }
  }

  decreaseZIndex(layerClientId:string)
  {
    for(let i = 0; i < this.layerList.length; i++)
    {
      if(this.layerList[i].clientId == layerClientId &&  i < this.layerList.length-1)
      {
        this.layerList[i].zindex--
        this.layerList[i+1].zindex++
      }
    }
  }

  setSyncStatus(clientId:string, status:string)
  {
    for(let i = 0; i < this.layerList.length; i++)  if(this.layerList[i].clientId == clientId)  this.layerList[i].syncStatus = status
  }

  getLayerList() {
    return this.layerList.sort((a:any, b:any) => {
        let x = a.zindex
        let y = b.zindex
        return (((x < y) ? -1 : ((x > y) ? 1 : 0)))*-1
    })
 }
}
