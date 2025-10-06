import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams,AlertController } from 'ionic-angular';
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { MapInputService } from '../../services/map/map-input.service'
import { MapSelectService } from '../../services/map/map-select.service'
import { NavigationService } from '../../services/map/navigation.service'
import { MeasurementService } from '../../services/map/measurement.service'
import { MapInputMeasurementService } from '../../services/map/map-input-measurement.service'
import { BufferService } from '../../services/map/buffer.service'
import { FeatureModifyService } from '../../services/map/feature-modify.service'
import { ProjectService } from '../../services/project/project.service'
import { LayerService } from '../../services/layer/layer.service'

import { ProjectList } from '../../classes/project-list.class'
import { Project } from '../../classes/project.class'
import { User } from '../../classes/user.class'
import { LayerList } from '../../classes/layer-list.class'
import { AttributeInput } from '../../classes/attribute-input.class'
import { PositionService } from '../../services/position.service'
import { ProjectionService } from '../../services/projection.service'

import { AttributeInputPage } from '../attribute-input/attribute-input'
import { MeasurementsPage } from '../measurements/measurements'
import { MeasurePanelPage } from '../measure-panel/measure-panel'

import * as ol from 'openlayers'
import * as turf from '@turf/turf'

@Component({
  selector: 'page-map',
  templateUrl: 'map.html',
})

export class MapPage {

  constructor(private navCtrl: NavController,
    private alertController: AlertController,
    private mapWrapperService:MapWrapperService,
    private mapInputService:MapInputService,
    private mapSelectService:MapSelectService,
    private navigationService:NavigationService,
    private featureModifyService:FeatureModifyService,
    private bufferService:BufferService,
    private positionService:PositionService,
    private projectService:ProjectService,
    private layerService:LayerService,
    private projectList:ProjectList,
    private projectionService:ProjectionService,
    private project:Project,
    private layerList:LayerList,
    private attributeInput:AttributeInput,
    private measurementService:MeasurementService,
    private mapInputMeasurementService:MapInputMeasurementService,
    private user:User,
    private navParams: NavParams) {
  }

  async ionViewDidLoad() {
    if(this.user.getIsLoggedIn())
    {
      /*if(this.project.clientId == '') {
        await this.projectService.prepareProjectList()
        let openResult = await this.projectService.open(this.projectList.projectList[0].uuid, this.projectList.projectList[0].clientId)
      }*/

      if(typeof this.mapWrapperService.map.getLayers != 'undefined') {
        await this.mapWrapperService.renderMap()
      } else {
        await this.mapWrapperService.init()
        await this.mapSelectService.init()
        await this.navigationService.init()

        this.featureModifyService.isClickListenerAdded = false
      }
      await this.mapInputService.init()
      
      //console.log('eovtowgs: ', this.projectionService.EOVToWgs([Number( 574539.38),Number(240828.29)]))
    } else {
      this.showErrorDialog('You are not logged in!')
    }
  }

  mapPressed(event:any)
  {
  /*  console.log('event: ', event)
    if(this.user.getIsLoggedIn())
    {
      if(!this.layerList.getActive().isInputInProgress && !this.featureModifyService.isModificationInProgress)
      {
        let alert = this.alertController.create({
          title: 'Aktuális pozíció',
          message:'pozi',
          buttons: [
            {
              text: 'Ok',
              role: 'cancel',
              handler: data => {
                console.log('Cancel clicked');
              }
            }
          ]
        })
        alert.present()
      }
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }*/
  }

  startInputClick()
  {
    if(!this.layerList.getActive().isInputInProgress && !this.featureModifyService.isModificationInProgress)
    {
      this.mapSelectService.clearSelection()
      this.layerList.getActive().inputPoints = []
      this.layerList.getActive().isInputInProgress = true
      this.attributeInput.processAttributeSchema(this.layerList.getActive().attributeSchema, [], false)
      this.attributeInput.feature = {
        properties:{
          clientId:''
        }
      }
      this.mapInputService.inputInfo  = {
        featureType: 'point',
        lastSectionLength:0,
        length: 0,
        area : 0,
        lastPoint: '---'
      }
    }
  }

  addFormInputClick()
  {
    let activeLayerSrs = this.layerList.getActive().srs
    let activeLayerSrsName = this.projectionService.translateEpsgToName(activeLayerSrs)

    let coordInput = this.alertController.create({
      title: 'Coordinates ('+activeLayerSrsName+'):',
      inputs: [
        {
          name: 'lat',
          placeholder: 'Lat/X',
          type: 'number'
        },
        {
          name: 'lon',
          placeholder: 'Lon/Y',
          type: 'number'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {

          }
        },
        {
          text: 'Ok',
          role:'cancel',
          handler: data => {
            if(this.projectionService.isCoordinateValid(activeLayerSrs, [Number(data.lat), Number(data.lon)]))
            {
              if(activeLayerSrs == 'EPSG:4326') this.mapInputService.addPointToInput([Number(data.lat), Number(data.lon)] )
              if(activeLayerSrs == 'EPSG:3857') this.mapInputService.addPointToInput(this.projectionService.webMercatorToWgs([Number(data.lat), Number(data.lon)]) )
              if(activeLayerSrs == 'EPSG:23700') this.mapInputService.addPointToInput(this.projectionService.EOVToWgs([Number(data.lat), Number(data.lon)]))
            } else {
              this.showErrorDialog('Not a valid coordinate pair!')
            }
          }
        }
      ]
    })
    coordInput.present()
  }

  addGpsInputClick()
  {
    let actualPosition = this.positionService.getPosition()
    if( actualPosition[0] == -1000 || actualPosition[1] == -1000 )  this.showErrorDialog('Input error! Your location is unknown.')
    else this.mapInputService.addPointToInput(<any>this.positionService.getPosition())
  }

  removeLastPointFromInputClick()
  {
    this.mapInputService.removeLastPointFromInput()
  }

  cancelInputClick()
  {
    this.mapInputService.cancelInput()
    this.layerList.getActive().isInputInProgress = false
  }

  showAttrInputClick()
  {
    this.navCtrl.push(AttributeInputPage)
  }

  clearSelectionClick()
  {
    this.mapSelectService.clearSelection()
  }

  modifyFeatureClick(feature:ol.Feature)
  {
    this.mapSelectService.setSelectBlocked(true)
    this.featureModifyService.startModification(feature)
    //this.mapSelectService.clearSelection()
  }

  cancelModificationClick()
  {
    this.mapSelectService.setSelectBlocked(false)
    this.featureModifyService.cancelModification()
  }

  async deleteSelectedFeaturesClick()
  {
    console.log('Delete res:', await this.mapSelectService.deleteSelectedFeatures())
    this.mapSelectService.clearSelection()
  }

  trackingOnClick()
  {
    let startRes = this.mapWrapperService.startTracking()
    if(!startRes.success)
    {
      if(startRes.message == 'noPosition') this.showErrorDialog('Your location is not available, check Your GPS settings!')
      else this.showErrorDialog('Error, tracking is not active!')
    }
  }

  trackingOffClick()
  {
    this.mapWrapperService.stopTracking()
  }

  measureFeaturesClick()
  {
    this.navCtrl.push(MeasurementsPage)
  }

  selectDestinationClick()
  {
    let activeLayerSrs = this.layerList.getActive().srs
    let activeLayerSrsName = this.projectionService.translateEpsgToName(activeLayerSrs)

    let destCoordInput = this.alertController.create({
      title: 'Coordinates ('+activeLayerSrsName+'):',
      inputs: [
        {
          name: 'lat',
          placeholder: 'Lat/X',
          type: 'number'
        },
        {
          name: 'lon',
          placeholder: 'Lon/Y',
          type: 'number'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {
            this.navigationService.stopNavigation()
            this.navigationService.isDestinationSelectOn = false
          }
        },
        {
          text: 'Ok',
          role:'cancel',
          handler: data => {
            if(this.projectionService.isCoordinateValid(activeLayerSrs, [Number(data.lat), Number(data.lon)]))
            {
              if(activeLayerSrs == 'EPSG:4326') this.navigationService.prepareDestinationPoint( [Number(data.lat), Number(data.lon)] )
              if(activeLayerSrs == 'EPSG:3857') this.navigationService.prepareDestinationPoint( this.projectionService.webMercatorToWgs([Number(data.lat), Number(data.lon)]))
              if(activeLayerSrs == 'EPSG:23700') {
                let preparedWgsCoords = this.projectionService.EOVToWgs([Number(data.lat), Number(data.lon)])
                this.navigationService.prepareDestinationPoint(preparedWgsCoords)
              }
              if(this.navigationService.destinationPoint != null) {
                let startRes = this.navigationService.startNavigation()
                if(!startRes.success)
                {
                  if(startRes.message == 'noPosition') this.showErrorDialog('Your position is not available, check Your GPS settings!')
                  else this.showErrorDialog('Error, navigation is not active!')

                  this.mapSelectService.clearSelection()
                  this.navigationService.stopNavigation()
                  this.navigationService.isDestinationSelectOn = false
                } else {
                  this.mapSelectService.clearSelection()

                }
              } else {
                this.showErrorDialog('Target setting is not successful!')
                this.navigationService.stopNavigation()
                this.navigationService.isDestinationSelectOn = false
              }
            } else {
              this.showErrorDialog('Not valid coordinate format!')
              this.navigationService.stopNavigation()
              this.navigationService.isDestinationSelectOn = false
            }
          }
        }
      ]
    })

    let alert = this.alertController.create({
      title: 'Set a target',
      buttons: [
        {
          text: 'From map',
          handler: data => {
            this.mapSelectService.clearSelection()
            this.navigationService.isDestinationSelectOn = true
          }
        },
        {
          text: 'From coords',
          role: 'cancel',
          handler: data => {
            this.navigationService.isDestinationSelectOn = true
            destCoordInput.present()
          }
        },
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {
            this.navigationService.stopNavigation()
            this.navigationService.isDestinationSelectOn = false
          }
        }
      ]
    })
    alert.present()
  }

  cancelDestinationSelectClick()
  {
    this.navigationService.stopNavigation()
    this.navigationService.isDestinationSelectOn = false
  }

  navigationOnClick()
  {
    if(this.navigationService.destinationPoint != null) {
      let startRes = this.navigationService.startNavigation()
      if(!startRes.success)
      {
        if(startRes.message == 'noPosition') this.showErrorDialog('Your position is not available, check Your GPS settings!')
        else this.showErrorDialog('Navigation is not successful!')
      } else {
        this.mapSelectService.clearSelection()
      }
    } else {
      this.showErrorDialog('Missing target!')
    }
  }

  navigateToFeatureClick()
  {
    let destFeature : ol.Feature = new ol.Feature()
    if(this.mapSelectService.selectedFeatures[0].getGeometry().getType().toLowerCase() == 'point')
    {
      destFeature = turf.centroid(turf.point(this.mapSelectService.selectedFeatures[0].getGeometry().getCoordinates()))
    } else if(this.mapSelectService.selectedFeatures[0].getGeometry().getType().toLowerCase() == 'linestring')
    {
      destFeature = turf.centroid(turf.lineString(this.mapSelectService.selectedFeatures[0].getGeometry().getCoordinates()))
    } else if(this.mapSelectService.selectedFeatures[0].getGeometry().getType().toLowerCase() == 'polygon')
    {
      destFeature = turf.centroid(turf.polygon(this.mapSelectService.selectedFeatures[0].getGeometry().getCoordinates()))
    }

    destFeature = new ol.Feature({
        geometry: new ol.geom.Point(ol.proj.transform(destFeature.geometry.coordinates, 'EPSG:3857', 'EPSG:4326')),
        name: ''
    })

    this.navigationService.prepareDestinationPoint( destFeature.getGeometry().getCoordinates() )
    if(this.navigationService.destinationPoint != null) {
      let startRes = this.navigationService.startNavigation()
      if(!startRes.success)
      {
        if(startRes.message == 'noPosition') this.showErrorDialog('Your position is not available, check Your GPS settings!')
        else this.showErrorDialog('Error, navigation is not active!')
      } else {
        this.mapSelectService.clearSelection()
      }
    } else {
      this.showErrorDialog('Missing target!')
    }
  }

  navigationOffClick()
  {
    this.navigationService.stopNavigation()
  }

  showMeasurementPanelOptionsClick()
  {
    this.navCtrl.push(MeasurePanelPage)
  }

  startPanelMeasurementClick() { this.measurementService.startMeasurement() }
  pausePanelMeasurementClick() { this.measurementService.pauseMeasurement() }

  showPanelAttrInputClick() {
    this.measurementService.pauseMeasurement()
    this.measurementService.prepareAttrInput()
    this.navCtrl.push(AttributeInputPage)
  }

  removeLastPointFromPanelInputClick() { this.measurementService.removeLastPointFromInput() }
  cancelPanelMeasurementClick() { this.measurementService.cancelMeasurement() }

  deletePointClick()
  {
    let alert = this.alertController.create({
      title: 'Are you sure to delete the selected point?',
      buttons: [
        {
          text: 'Delete',
          role: 'cancel',
          handler: data => {
            this.featureModifyService.deleteSelectedPointFromFeature()
          }
        },
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })
    alert.present()
  }

  createBuffersClick()
  {
    let bufferDialog = this.alertController.create({
      title: 'Buffer radius (m):',
      inputs: [
        {
          name: 'radius',
          placeholder: 'Buffer radius (m)',
          type: 'number'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {

          }
        },
        {
          text: 'Ok',
          role: 'cancel',
          handler: data => {
            if(data.radius.match( /^(\d+\.?\d*|\.\d+)$/ )){
              console.log('gen buffer..')
              this.bufferService.generateBuffers(this.mapSelectService.selectedFeatures, Number(data.radius))
            } else {
              this.showErrorDialog('Wrong radius format!')
            }
          }
        },
      ]
    })
    bufferDialog.present()
  }

  mapInputMeasurementStartClick()
  {
    let dialog = this.alertController.create({
      title: 'Measurment type:',
      buttons: [
        {
          text: 'Distance',
          role: 'cancel',
          handler: data => {
            this.mapInputMeasurementService.startDistanceMeasurement()
          }
        },
        {
          text: 'Perimeter and Area',
          role: 'cancel',
          handler: data => {
            this.mapInputMeasurementService.startAreaMeasurement()
          }
        },
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {
          }
        }
      ]
    })
    dialog.present()
  }

  addGpsPointToMapInputMeasurementClick()
  {
    let actualPosition = this.positionService.getPosition()
    if( actualPosition[0] == -1000 || actualPosition[1] == -1000 )  this.showErrorDialog('Your position is not available, check Your GPS settings!')
    else this.mapInputMeasurementService.addPoint(<any>actualPosition)
  }

  addFormInputToMapInputMeasurementClick()
  {
    let activeLayerSrs = this.layerList.getActive().srs
    let activeLayerSrsName = this.projectionService.translateEpsgToName(activeLayerSrs)

    let destCoordInput = this.alertController.create({
      title: 'Coordinates ('+activeLayerSrsName+'):',
      inputs: [
        {
          name: 'lat',
          placeholder: 'Lat/X',
          type: 'number'
        },
        {
          name: 'lon',
          placeholder: 'Lon/Y',
          type: 'number'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {
            this.navigationService.stopNavigation()
            this.navigationService.isDestinationSelectOn = false
          }
        },
        {
          text: 'Ok',
          role:'cancel',
          handler: data => {
            if(this.projectionService.isCoordinateValid(activeLayerSrs, [Number(data.lat), Number(data.lon)]))
            {
              let pointToAdd :any = []
              if(activeLayerSrs == 'EPSG:4326') pointToAdd = [Number(data.lat), Number(data.lon)]
              if(activeLayerSrs == 'EPSG:3857') pointToAdd = this.projectionService.webMercatorToWgs([Number(data.lat), Number(data.lon)])
              if(activeLayerSrs == 'EPSG:23700')  pointToAdd = this.projectionService.EOVToWgs([Number(data.lat), Number(data.lon)])

              this.mapInputMeasurementService.addPoint(<any>pointToAdd)
            } else {
              this.showErrorDialog('Coordinate format is not valid!')
              this.navigationService.stopNavigation()
              this.navigationService.isDestinationSelectOn = false
            }
          }
        }
      ]
    })
    destCoordInput.present()
  }
  mapInputMeasurementCloseClick()
  {
    this.mapInputMeasurementService.exitMeasurement()
  }

  removeLastPointFromMapInputMeasurementClick()
  {
    this.mapInputMeasurementService.removeLastPointFromInput()
  }

  cleanBuffersClick()
  {
    this.bufferService.deleteBuffers()
  }

  enableModifyPointMoveClick()
  {
    this.featureModifyService.enableModifyPointMove()
  }

  cancelModifyPointMoveClick()
  {
    this.featureModifyService.cancelModifyPointMove()
  }

  acceptModifyPointMoveClick()
  {
    this.featureModifyService.acceptModifyPointMove()
  }

  addPointToModifyClick()
  {
    let activeLayerSrs = this.layerList.getActive().srs
    let activeLayerSrsName = this.projectionService.translateEpsgToName(activeLayerSrs)

    let manualCoordInput = this.alertController.create({
      title: 'Coordinates ('+activeLayerSrsName+'):',
      inputs: [
        {
          name: 'lat',
          placeholder: 'Lat/X',
          type: 'number'
        },
        {
          name: 'lon',
          placeholder: 'Lon/X',
          type: 'number'
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {
            this.navigationService.stopNavigation()
            this.navigationService.isDestinationSelectOn = false
          }
        },
        {
          text: 'Ok',
          role:'cancel',
          handler: data => {

            if(this.projectionService.isCoordinateValid(activeLayerSrs, [Number(data.lat), Number(data.lon)]))
            {
              let addRes :boolean = false
              if(activeLayerSrs == 'EPSG:4326') addRes = this.featureModifyService.addPointToModification( [Number(data.lat), Number(data.lon)] )
              if(activeLayerSrs == 'EPSG:3857') addRes = this.featureModifyService.addPointToModification( this.projectionService.webMercatorToWgs([Number(data.lat), Number(data.lon)]))
              if(activeLayerSrs == 'EPSG:23700') addRes = this.featureModifyService.addPointToModification( this.projectionService.EOVToWgs([Number(data.lat), Number(data.lon)]))

              if( addRes) this.showSuccessDialog('Point added to the shape')
              if(!addRes) this.showSuccessDialog('Point addition is failed!')
            } else {
              this.showErrorDialog('Coordinate format is not valid!')
              this.navigationService.stopNavigation()
              this.navigationService.isDestinationSelectOn = false
            }
          }
        }
      ]
    })

    let inputDialog = this.alertController.create({
      title: 'Choose a coordinate:',
      buttons: [
        {
          text: 'From map',
          handler: data => {
            this.featureModifyService.enableMapInput()
          }
        },
        {
          text: 'From coordinates',
          role:'cancel',
          handler: data => {
            manualCoordInput.present()
          }
        },
        {
          text: 'From current position',
          handler: data => {
            let actualPosition = this.positionService.getPosition()
            if( actualPosition[0] == -1000 || actualPosition[1] == -1000 )  this.showErrorDialog('GPS alapú bevitel sikertelen: Nincs elérhető pozíció!')
            else this.featureModifyService.addPointToModification(<[number,number]>this.positionService.getPosition())
          }
        },
        {
          text: 'Cancel',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })

    if(this.featureModifyService.featureToModify.getGeometry().getType().toLowerCase() == 'point' && this.featureModifyService.pointOlFeatures.length > 0)
    {
      this.showErrorDialog("To add a new point, first delete the current point!")
    } else {
      inputDialog.present()
    }
  }

  acceptMapInputPointClick()
  {
    this.featureModifyService.finishMapInput()
  }

  cancelMapInputClick()
  {
    this.featureModifyService.cancelMapInput()
  }

  showErrorDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Error',
      message: text,
      buttons: [
        {
          text: 'Ok',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })
    alert.present()
  }

  showSuccessDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Operation successful!',
      message: text,
      buttons: [
        {
          text: 'Ok',
          role: 'cancel',
          handler: data => {

          }
        }
      ]
    })
    alert.present()
  }

}
