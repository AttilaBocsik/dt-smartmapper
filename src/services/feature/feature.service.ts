//NG4 core imports
import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model'
import { Project } from '../../classes/project.class';
import { User } from '../../classes/user.class';
import { LayerList } from '../../classes/layer-list.class';
import { LayerLocalService } from '../layer/layer-local.service';
import { FeatureLocalService } from './feature-local.service';
import { FeatureCloudService } from './feature-cloud.service';
import { LayerCloudService } from '../layer/layer-cloud.service';
import { SocketHandlerService } from '../socket-handler.service';
import { ImageService } from '../image/image.service';
import * as uuid from 'uuid'

@Injectable()
export class FeatureService {

  constructor(private project:Project,
    private layerLocalService:LayerLocalService,
    private featureLocalService:FeatureLocalService,
    private featureCloudService:FeatureCloudService,
    private socketHandlerService:SocketHandlerService,
    private user:User,
    private layerList:LayerList,
    private layerCloudService:LayerCloudService,
    private imageService: ImageService){

  }

  /**
  * Réteg featureStream elindítása és kezelése
  */
  async startAndHandleFeatureStream(projectUuid:string, layerUuid:string, projectClientId:string, layerClientId:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>((resolve:Function) => {
      try{
        this.unsubscribeSocket()
        let receivedChunks = 0
        this.socketHandlerService.socket.emit('clientEvent', {controller:'layer', action:'startChunkStream', data:{ chunk:{size:15, id:0}, layer:{uuid:layerUuid}, project:{uuid:projectUuid}}})
        this.socketHandlerService.socket.on('layerChunk', async (eventResult: AsyncResponse) => {
          receivedChunks++
          if( eventResult.data.chunk.features.length > 0)
          {
            let saveLayerChunkToDbRes = await this.saveLayerChunkToDb(projectUuid, layerUuid, projectClientId, layerClientId, eventResult.data.chunk)
            if(!saveLayerChunkToDbRes.success) {
              this.unsubscribeSocket()
              return resolve({success:false, data:{}, message:saveLayerChunkToDbRes.message})
            }
          }
          if(receivedChunks == eventResult.data.chunkCount) {
            this.unsubscribeSocket()
            return resolve({success:true, data:{}, message:''})
          }
        })

        this.socketHandlerService.socket.on('clientEventError', (eventResult: AsyncResponse) => {
          if(eventResult.success == false && eventResult.data.eventData.controller == 'layer' && eventResult.data.eventData.action == 'startChunkStream') {
            console.log('!!!  Start layer chunk stream error: ', eventResult.message)
            return resolve({success:false, data:{}, message:''})
          }
        })
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/startAndHandleFeatureStream error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Streamből jövő feature-ök feldoldozása, mentése db-be
  */
  async saveLayerChunkToDb(projectUuid:string, layerUuid:string, projectClientId:string, layerClientId:string, chunk:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        for(let i = 0; i < chunk.features.length; i++)
        {
          let saveFeatureRes = await this.featureLocalService.saveCloudFeature(projectClientId, layerClientId, chunk.features[i])
          if(!saveFeatureRes.success) throw new Error('Save feature to local db error'+ saveFeatureRes.message)
        }
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/saveLayerChunkToDb error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Sync layer ft list
  */
  async syncLayerFeatureList(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let filteredLayerList = this.layerList.layerList.filter((layer:any) => layer.clientId == layerClientUuid)
        if(filteredLayerList.length != 1) throw new Error('Layer not found!')

        if(filteredLayerList[0].syncStatus != 'local')
        {
          let fts = await this.featureLocalService.getFeatureList( layerClientUuid, projectClientUuid)
          if(fts.data.featureList.length < 1)
          {
            let chunkStreamRes =  await this.startAndHandleFeatureStream(projectUuid, layerUuid, projectClientUuid, layerClientUuid)
            if(!chunkStreamRes.success) throw new Error('Cannot sync features (stream err): '+chunkStreamRes.message)
          }

          let syncNewFeaturesRes = await this.syncNewFeatures(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if(!syncNewFeaturesRes.success) throw new Error('Cannot sync new features: '+syncNewFeaturesRes.message)

          //uj fenykepek
          let syncNewImagesRes = await this.imageService.syncNewImages(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if (!syncNewImagesRes.success) throw new Error('Cannot sync new image: ' + syncNewImagesRes.message)

          let modifiedFeatures = await this.syncModifiedFeatures(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if(!modifiedFeatures.success) throw new Error('Cannot sync modified features: '+modifiedFeatures.message)

          let deleteFeaturesRes = await this.syncDeletedFeatures(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if(!deleteFeaturesRes.success) throw new Error('Cannot sync deleted features: '+deleteFeaturesRes.message)

          //kep torles
          let syncDeleteImagesRes = await this.imageService.syncDeletedImages(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if (!syncDeleteImagesRes.success) throw new Error('Cannot sync deleted images: ' + syncDeleteImagesRes.message)

          let syncDeletedImagesClientRes = await this.imageService.syncDeletedImagesClient(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if (!syncDeletedImagesClientRes.success) throw new Error('Cannot sync deleted images for Client: ' + syncDeletedImagesClientRes.message)

          let cloudUuids = await this.layerCloudService.getUuidList(projectUuid, layerUuid)
          if(!cloudUuids.success) throw new Error('Cannot get feature uuid list from cloud: '+cloudUuids.message)

          let deleteLocalRes = await this.deleteUnexistingFeatures(projectClientUuid, layerClientUuid, cloudUuids.data.featureUuidList)
          if(!deleteLocalRes.success) throw new Error('Cannot delete unexisting features: '+deleteLocalRes.message)

          let downloadUnexistingFeaturesRes = await this.downloadUnexistingFeatures(projectClientUuid, layerClientUuid, projectUuid, layerUuid, cloudUuids.data.featureUuidList)
          if(!downloadUnexistingFeaturesRes.success) throw new Error('Cannot download unexisting features: '+downloadUnexistingFeaturesRes.message)

          //letoltes
          let syncDownloadImagesCloudRes = await this.imageService.syncDownloadImagesCloud(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if (!syncDownloadImagesCloudRes.success) throw new Error('Cannot sync download images for Cloud: ' + syncDownloadImagesCloudRes.message)

        } else {
          let syncAllFeaturesRes = await this.syncAllFeatures(projectClientUuid, layerClientUuid, projectUuid, layerUuid)
          if(!syncAllFeaturesRes.success) throw new Error('Cannot sync all features: '+syncAllFeaturesRes.message)
        }
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncLayerFeatureList error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Sync all the features
  */
  async syncAllFeatures(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let newFeatures = await this.featureLocalService.getAllFeatureList(layerClientUuid, projectClientUuid)
        let ftFragment : any = []
        for(let i = 0; i < newFeatures.data.featureList.length; i++ )
        {

          newFeatures.data.featureList[i].geoJsonFeature.type="Feature"
          ftFragment.push(newFeatures.data.featureList[i].geoJsonFeature)
          if(i % 49 == 0 && i != 0) {
            let syncRes = await this.featureCloudService.syncUnexisting(projectUuid, layerUuid, {type:'FeatureCollection', features:ftFragment})

            if(!syncRes.success) throw new Error('Cannot sync new features: '+ syncRes.message)
            await this.handleNewFragmentSyncRes(projectClientUuid, layerClientUuid, projectUuid, layerUuid, ftFragment, syncRes.data)

            ftFragment = []
          }
        }

        if(ftFragment.length > 0) {
          let syncRes = await this.featureCloudService.syncUnexisting(projectUuid, layerUuid, {type:'FeatureCollection', features:ftFragment})

          if(!syncRes.success) throw new Error('Cannot sync new features: '+ syncRes.message)
          await this.handleNewFragmentSyncRes(projectClientUuid, layerClientUuid, projectUuid, layerUuid, ftFragment, syncRes.data)

        }

        let syncActionChange = await this.featureLocalService.setManySyncAction(projectClientUuid, layerClientUuid, 'new', 'none')
        if(!syncActionChange.success) throw new Error('Cannot set synaction from new to none: '+syncActionChange.message)

        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncNewFeatures error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Sync new features
  */
  async syncNewFeatures(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let newFeatures = await this.featureLocalService.getFeatureListBySyncAction(layerClientUuid, projectClientUuid, 'new')
        let ftFragment : any = []
        for(let i = 0; i < newFeatures.data.featureList.length; i++ )
        {
          newFeatures.data.featureList[i].geoJsonFeature.type="Feature"
          ftFragment.push(newFeatures.data.featureList[i].geoJsonFeature)
          if(i % 49 == 0 && i != 0) {
            let syncRes = await this.featureCloudService.syncUnexisting(projectUuid, layerUuid, {type:'FeatureCollection', features:ftFragment})
            if(!syncRes.success) throw new Error('Cannot sync new features: '+ syncRes.message)
            await  this.handleNewFragmentSyncRes(projectClientUuid, layerClientUuid, projectUuid, layerUuid, ftFragment, syncRes.data)
            ftFragment = []
          }
        }
        //console.log('feltoltendo new feature list',ftFragment)
        if(ftFragment.length > 0) {
          let syncRes = await this.featureCloudService.syncUnexisting(projectUuid, layerUuid, {type:'FeatureCollection', features:ftFragment})
          if(!syncRes.success) throw new Error('Cannot sync new features: '+ syncRes.message)
          await this.handleNewFragmentSyncRes(projectClientUuid, layerClientUuid, projectUuid, layerUuid, ftFragment, syncRes.data)

        }

        let syncActionChange = await this.featureLocalService.setManySyncAction(projectClientUuid, layerClientUuid, 'new', 'none')
        if(!syncActionChange.success) throw new Error('Cannot set synaction from new to none: '+syncActionChange.message)
        //console.log('feature list syncAction=none',await this.featureLocalService.getFeatureListBySyncAction(layerClientUuid, projectClientUuid, 'none'))
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncNewFeatures error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  async handleNewFragmentSyncRes(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string, ftFragment:Array<any>, syncResultData:any) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        for(let i = 0; i < syncResultData.geojson.features.length; i++)
        {
          let updateRes = await this.featureLocalService.updateSyncedNewFeature(syncResultData.geojson.features[i].initClientId, layerClientUuid, projectClientUuid, syncResultData.geojson.features[i])
          if(!updateRes.success) throw new Error('Cannot update cloud infos in local ft db:'+ updateRes.message + ' DATA:'+ JSON.stringify(updateRes.data))
        }
        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/hanldleNewFragemtenSyncRes error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  async deleteUnexistingFeatures(projectClientId: string, layerClientId: string, cloudUuidList:Array<string>) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let fts = await this.featureLocalService.getFeatureClientAndUuidList( layerClientId, projectClientId)
        if(!fts.success) throw new Error('Cannot get uuid&clientid list from local: '+ fts.message)

        for(let i = 0; i < fts.data.featureList.length; i++) {
          if(cloudUuidList.indexOf(fts.data.featureList[i].uuid) < 0)
          {
            let deleteRes = await this.featureLocalService.deleteOneFromDb(fts.data.featureList[i].clientId, layerClientId, projectClientId)
            if(!deleteRes.success) throw new Error('Cannot delete feature: '+deleteRes.message + " DATA: "+ JSON.stringify(deleteRes.data))
          }
        }

        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/hanldleNewFragemtenSyncRes error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }


  /**
  * Sync modified features
  */
  async syncModifiedFeatures(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let modifiedFeatures = await this.featureLocalService.getFeatureListBySyncAction(layerClientUuid, projectClientUuid, 'modify')
        for(let i = 0; i < modifiedFeatures.data.featureList.length; i++ )
        {
          modifiedFeatures.data.featureList[i].geoJsonFeature.type = 'Feature'
          let syncRes = await this.featureCloudService.modify(projectUuid, layerUuid, {type:'FeatureCollection', features:[modifiedFeatures.data.featureList[i].geoJsonFeature]})
          if(!syncRes.success) {
            syncRes = await this.featureCloudService.syncUnexisting(projectUuid, layerUuid, {type:'FeatureCollection', features:[modifiedFeatures.data.featureList[i].geoJsonFeature]})
            if(!syncRes.success) throw new Error('Cannot sync modification (not found, as new feature): '+ syncRes.message)
          }
        }
        let syncActionChange = await this.featureLocalService.setManySyncAction(projectClientUuid, layerClientUuid, 'modify', 'none')
        if(!syncActionChange.success) throw new Error('Cannot set synaction from new to none: '+syncActionChange.message)

        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncModifiedFeatures error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Sync deleted features
  */
  async syncDeletedFeatures(projectClientUuid: string, layerClientUuid: string, projectUuid:string, layerUuid:string) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let deletedFeatures = await this.featureLocalService.getFeatureListBySyncAction(layerClientUuid, projectClientUuid, 'delete')
        let ftFragment : any = []
        for(let i = 0; i < deletedFeatures.data.featureList.length; i++ )
        {
          ftFragment.push(deletedFeatures.data.featureList[i].geoJsonFeature.properties.geometryId)
          if(i % 49 == 0 && i != 0) {
            let syncRes = await this.featureCloudService.del(projectUuid, layerUuid, ftFragment)
            if(!syncRes.success) throw new Error('Cannot sync deleted features: '+ syncRes.message)
            ftFragment = []
          }
        }

        if(ftFragment.length > 0) {
          let syncRes = await this.featureCloudService.del(projectUuid, layerUuid, ftFragment)
          if(!syncRes.success) throw new Error('Cannot sync deleted features: '+ syncRes.message)
        }

        let syncActionChange = await this.featureLocalService.setManySyncAction(projectClientUuid, layerClientUuid, 'delete', 'none')
        if(!syncActionChange.success) throw new Error('Cannot set synaction from new to none: '+syncActionChange.message)

        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncModifiedFeatures error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }

  /**
  * Sync deleted features
  */
  async downloadUnexistingFeatures(projectClientId: string, layerClientId: string, projectUuid:string, layerUuid:string, cloudUuidList:Array<string>) : Promise<AsyncResponse>
  {
    return new Promise<AsyncResponse>(async(resolve:Function) => {
      try{
        let fts = await this.featureLocalService.getFeatureClientAndUuidList( layerClientId, projectClientId)
        if(!fts.success) throw new Error('Cannot get uuid&clientid list from local: '+ fts.message)
        let localUuidList : Array<string> = []
        for(let i = 0; i < fts.data.featureList.length; i++) localUuidList.push(fts.data.featureList[i].uuid)

        let featuresToDownload = cloudUuidList.filter( (uuid:string) => localUuidList.indexOf(uuid) < 0)

        let ftFragment : any = []
        for(let i = 0; i < featuresToDownload.length; i++ )
        {
          ftFragment.push(featuresToDownload[i])
          if(i % 49 == 0 && i != 0) {
            let syncRes = await this.featureCloudService.get(projectUuid, layerUuid, ftFragment)
            if(!syncRes.success) throw new Error('Cannot get features from cloud: '+ syncRes.message)
            ftFragment = []
          }
        }

        if(ftFragment.length > 0) {
          let syncRes = await this.featureCloudService.get(projectUuid, layerUuid, ftFragment)
          if(!syncRes.success) throw new Error('Cannot get features from cloud: '+ syncRes.message)
          let saveLayerChunkToDbRes = await this.saveLayerChunkToDb(projectUuid, layerUuid, projectClientId, layerClientId, syncRes.data.geojson)
          if(!saveLayerChunkToDbRes.success) throw new Error('Cannot save downloaded features: '+saveLayerChunkToDbRes.message)
        }

        return resolve({success: true, data: {}, message: ''})
      } catch (ex) {
        //TODO: Log service integration
        console.error('FeatureService/syncModifiedFeatures error. Ex:', ex)
        return resolve({success: false, data: {}, message: 'applicationError'})
      }
    })
  }


  private unsubscribeSocket()
  {
    this.socketHandlerService.socket.removeAllListeners("clientEventError")
    this.socketHandlerService.socket.removeAllListeners("layerChunk")
    this.socketHandlerService.socket.removeAllListeners("layerDelete")
  }
}
