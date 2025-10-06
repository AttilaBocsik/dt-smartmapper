import { Injectable } from '@angular/core';
import { LayerList } from '../../classes/layer-list.class';
import { PositionService } from '../position.service'
import { OrientationService } from '../orientation.service'
import { AsyncResponse } from '../../models/async-response.model'
import * as ol from 'openlayers'
import { basicStyle, selectStyle, positionStyle, navigationStyle, bufferStyle, modificationStyle } from './assets/styles'
import * as uuid from 'uuid/v1'
const budapest = ol.proj.fromLonLat([19.091924, 47.560482])

@Injectable()
export class MapWrapperService {
  /**
  * Az OpenLayers map objektum, maga a térkép ami meg fog jelenni az alkalmazás felhasználói felületén
  */
  public map : ol.Map = {}

  /**
  * Szükség van-e OpenStreetMap háttértérképre (hozzáadja-e a réteget)
  */
  private isOsmRasterShown : boolean = true


  /**
  * Kövessük-e a gps pozit?
  */
  private isTrackingOn :boolean = false

  private trackingSubscription : any = null

  constructor(private layerList:LayerList, private positionService:PositionService, private orientationService:OrientationService)
  {

  }

  /*
  * A térkép és a hozzá kötödő kiegészítők inicializálása
  */
  public async init() : Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        this.isOsmRasterShown = true
        if(! await this.initMap()) throw new Error ('Map init was not true!')

        let startRes = await this.positionService.startGps()
        if(startRes.success == true){
          await this.positionService.getGps()
          await this.orientationService.startCompass()
        }

        return resolve(true)
      } catch(ex) {
        console.error('Map init error: ', ex)
        return resolve(false)
      }
    })
  }

  public renderMap() : Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        if( ! (Object.keys(this.map).length === 0))
        {
          this.map.setTarget(document.getElementById('map'))
          this.map.updateSize()
        }
        return resolve(true)
      } catch(ex) {
        console.error('Map render error: ', ex)
        return resolve(false)
      }
    })
  }

  /**
  * Kizárólag a  térkép (középpont, rétegek, stb) inicializálása
  */
  private initMap(): Promise<boolean>
  {
    return new Promise<boolean>( async (resolve:Function) => {
      try{
        let view = new ol.View({
          center: budapest,
          zoom: 18
        })

        this.map = new ol.Map({
          layers: this.prepareLayers(),
          projection: 'EPSG:4326',
          hitTolerance: 100,
          renderer: 'dom',
          controls: ol.control.defaults({
            attributionOptions: ({
              collapsible: false
            })
          }).extend([
            new ol.control.ScaleLine(), new ol.control.ZoomSlider()
          ]),
          target: document.getElementById('map'),
          view: view
        })
        this.adjustZIndexes()
        this.handleGpsPosition()
        this.registerMapEvents()
        return resolve(true)
      } catch(ex) {
        console.error('Map init error: ', ex)
        return resolve(false)
      }
    })
  }

  /**
  * Vektor réteg hozzáadása a térképhez
  */
  public addVectorLayer(layerToAdd:any)
  {
    this.map.addLayer( this.createVectorLayer( layerToAdd.clientId, {type:'FeatureCollection', features: layerToAdd.featureList } ) )
  }

  public removeVectorLayer(clientId:string)
  {
    this.map.removeLayer(this.findOlLayer(clientId))
  }
  /**
  * Raszter és vektor rétegek előkészítése a térkép számára értelmezhető formában.
  */
  private prepareLayers(): Array<ol.layer>
  {
    let olLayers : Array<ol.layer> = []
    if(this.isOsmRasterShown) olLayers.push(this.generateBackgroundRaster(new ol.source.OSM({cacheSize: 2048}), 'bgraster'))
    for(let i = 0; i < this.layerList.layerList.length; i++) olLayers.push(this.createVectorLayer(this.layerList.layerList[i].clientId, {type:'FeatureCollection', features: this.layerList.layerList[i].featureList}))
    olLayers.push(this.createVectorLayer('drawlayer', {type:'FeatureCollection', features: []}))
    olLayers.push(this.createModificationLayer())
    olLayers.push(this.createModificationFeatureLayer())
    olLayers.push(this.createSelectLayer())
    olLayers.push(this.createPositionLayer())
    olLayers.push(this.createNavigationLayer())
    olLayers.push(this.createBufferLayer())
    olLayers.push(this.createMapInputMeasurementLayer())
    return olLayers
  }

  /**
  * Z-indexek beállítása layerlist-ben tároltak szerint
  */
  public adjustZIndexes()
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      let filteredLayers = this.layerList.layerList.filter((layer:any)=> layer.clientId == olLayerList[i].get('id'))
      if(filteredLayers.length == 1)  {
        olLayerList[i].setZIndex(filteredLayers[0].zindex+1)
      }
    }
    this.findOlLayer('drawlayer').setZIndex(this.layerList.layerList.length+2)
    this.findOlLayer('selectLayer').setZIndex(this.layerList.layerList.length+3)
    this.findOlLayer('positionLayer').setZIndex(this.layerList.layerList.length+2)
    this.findOlLayer('modificationLayer').setZIndex(this.layerList.layerList.length+6)
    this.findOlLayer('modificationFeatureLayer').setZIndex(this.layerList.layerList.length+5)
    this.findOlLayer('navigationLayer').setZIndex(this.layerList.layerList.length+4)
    this.findOlLayer('bufferLayer').setZIndex(this.layerList.layerList.length+2)
    this.findOlLayer('mapInputMeasurementLayer').setZIndex(this.layerList.layerList.length+6)
  }

  /**
  * tracking elkezése
  */
  public startTracking() :AsyncResponse
  {
    if(!this.isTrackingOn)
    {
      let actualPosition = this.positionService.getPosition()
      if( actualPosition[0] != -1000 && actualPosition[1] != -1000 )
      {
        this.map.getView().setCenter(ol.proj.transform(actualPosition, 'EPSG:4326', 'EPSG:3857'))
        this.map.getView().setRotation( ((this.orientationService.getOrientation())/180*3.141592654)*-1 )

        this.trackingSubscription = this.positionService.position.subscribe((data:any) => {
          this.map.getView().setCenter(ol.proj.transform(data, 'EPSG:4326', 'EPSG:3857'))
          this.map.getView().setRotation( ((this.orientationService.getOrientation())/180*3.141592654)*-1  )
        })
        this.map.getView().setZoom(18)
        this.isTrackingOn = true
        return {success:true, data:{}, message:''}
      } else {
        return {success:false, data:{}, message:'noPosition'}
      }
    }
  }

  /**
  * tracking befejezése
  */
  public stopTracking()
  {
    if(this.trackingSubscription != null )
    {
      this.trackingSubscription.unsubscribe()
      this.isTrackingOn = false
    }
  }

  /**
  * Map events, disable gps tracking
  */
  private registerMapEvents()
  {
    this.map.on('movestart', (evt:any) => {
//      if(this.shouldStopTrackOnEvent) this.stopTracking()
    })
  }

  private handleGpsPosition()
  {
    try{
      this.positionService.position.subscribe((data:any) => {
         this.cleanOlLayer('positionLayer')
         let olFt = new ol.Feature({
           geometry: new ol.geom.Point(ol.proj.transform(data, 'EPSG:4326', 'EPSG:3857')),
           name: ''
         })
         this.addFeatureToOlLayer('positionLayer', olFt)
      })
    } catch(ex) {
      console.log('handle position err: ', ex)
    }
  }

  /**
  * GEOJSON forrás ol.vector réteggé alakítása
  */
  private createVectorLayer(layerId:string, geoJsonSource: any): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return basicStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures(geoJsonSource, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', layerId)
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createLayer err: ', ex)
      return -1
    }
  }

  /**
  * Ebben a rétegben lesznek a kijelölések
  */
  private createSelectLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return selectStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'selectLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createLayer err: ', ex)
      return -1
    }
  }

  /**
  * Ebben a rétegben lesz a pozíció
  */
  private createPositionLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return positionStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'positionLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createPositionLayer err: ', ex)
      return -1
    }
  }


  /**
  * Ebben a rétegben lesz a navigáció
  */
  private createNavigationLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return navigationStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'navigationLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createPositionLayer err: ', ex)
      return -1
    }
  }

  /**
  * Ebben a rétegben lesznek a bufferek
  */
  private createBufferLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return bufferStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'bufferLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createPositionLayer err: ', ex)
      return -1
    }
  }

  /**
  * Ebben a rétegben lesz a módosítás
  */
  private createModificationLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return modificationStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'modificationLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createModificationLayer err: ', ex)
      return -1
    }
  }

  private createModificationFeatureLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return modificationStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'modificationFeatureLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createModificationLayer err: ', ex)
      return -1
    }
  }

  private createMapInputMeasurementLayer(): ol.layer.Vector
  {
    try{
      var addStyle = function (feature:any) {
        return modificationStyle[feature.getGeometry().getType()]
      }

      var geojsonIn = new ol.format.GeoJSON()
      var feature = geojsonIn.readFeatures({type:'FeatureCollection', features:[]}, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      })

      var source = new ol.source.Vector({
        features: feature
      })

      var vectorLayer = new ol.layer.Vector({
        source: source,
        style: addStyle
      })
      vectorLayer.set('id', 'mapInputMeasurementLayer')
      // vectorLayer.setZIndex(zIndex);
      return vectorLayer
    } catch(ex) {
      console.log('createMapInputMeasurementLayer err: ', ex)
      return -1
    }
  }


  /**
  * Raszter háttértérképi réteg előállítása
  */
  private generateBackgroundRaster(source: ol.source, name: string ) : ol.layer.Tile
  {
    let layer = new ol.layer.Tile({
      source: source
    })
    layer.set('id', 'bgraster')
    return layer
  }

  //HELPERS
  public addFeatureToOlLayer(layerId:string, olFeature:ol.Feature)
  {
    let layer = this.findOlLayer(layerId)
    if(layer != -1) layer.getSource().addFeature(olFeature)
  }

  public removeFeatureFromOlLayer(layerId:string, olFeature:ol.Feature)
  {
    //layer.getSource().removeFeature(layer.getSource().getFeatureById(id));
    let layer = this.findOlLayer(layerId)

    if(layer != -1 ) {
      let filteredFeatures = layer.getSource().getFeatures().filter((olFt:ol.Feature) => olFt.getProperties().clientId ==  olFeature.getProperties().clientId)
      if(filteredFeatures.length > 0) layer.getSource().removeFeature(filteredFeatures[0])
    }
  }

  removeFeatureFromOlLayerByClientId(layerId:string, featureId:string)
  {
    let olLayer = this.findOlLayer(layerId)

    if(olLayer != -1)
    {
      let olFeatures = olLayer.getSource().getFeatures().filter((ft:ol.Feature) => ft.getProperties().clientId == featureId)
      if(olFeatures.length == 1)  olLayer.getSource().removeFeature(olFeatures[0])
    }
  }

  public findOlLayer(id:string)
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') == id) return olLayerList[i]
    }
    return -1
  }

  public setLayerOpacity(id:string, opacity: number)
  {
    if(opacity >= 0 && opacity <= 100)
    {
      let layer = this.findOlLayer(id)
      if(layer != -1)
      {
        layer.setOpacity(opacity/100)
      }
    }
  }

  public cleanOlLayer(id:string)
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') == id) olLayerList[i].getSource().clear()
    }
    return -1
  }

  public hideAllVectorLayers()
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') != 'bgraster') olLayerList[i].setVisible(false)
    }
    return -1
  }

  public showAllVectorLayers()
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') != 'bgraster') olLayerList[i].setVisible(true)
    }
    return -1
  }

  public showLayer(id:string)
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') == id ) olLayerList[i].setVisible(true)
    }
    return -1
  }

  public hideLayer(id:string)
  {
    let olLayerList = this.map.getLayers().getArray()
    for(let i = 0; i < olLayerList.length; i++)
    {
      if(olLayerList[i].get('id') == id) olLayerList[i].setVisible(false)
    }
    return -1
  }

  //Geojson
  featureToGeoJson(feature: any)
  {
    let format = new ol.format.GeoJSON()
    let geoArray = format.writeFeatures([feature],{
      featureProjection: 'EPSG:3857',
      dataProjection: 'EPSG:4326'
    })
    return JSON.parse(geoArray).features[0]
  }

  geoJsonToFeature(feature:any)
  {
    let format = new ol.format.GeoJSON()
    return format.readFeatures(feature,{
      featureProjection: 'EPSG:3857',
      dataProjection: 'EPSG:4326'
    })
  }

  //getters
  getIsTrackingOn() {
    return this.isTrackingOn
  }

}
