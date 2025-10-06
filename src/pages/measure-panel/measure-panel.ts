import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController } from 'ionic-angular';
import { LayerList } from '../../classes/layer-list.class'
import { MapInputService } from '../../services/map/map-input.service'
import { MeasurementService } from '../../services/map/measurement.service'
import { AttributeInputPage } from '../attribute-input/attribute-input'
import { AttributeInput } from '../../classes/attribute-input.class'

@Component({
  selector: 'page-measure-panel',
  templateUrl: 'measure-panel.html',
})
export class MeasurePanelPage {

  constructor(public navCtrl: NavController,
    private layerList:LayerList,
    private alertController:AlertController,
    private mapInputService:MapInputService,
    private attributeInput:AttributeInput,
    private measurementService:MeasurementService,
    private navParams: NavParams) {
  }

  ionViewDidLoad() {
    this.measurementService.selectedLayerClientId = this.layerList.getActive().clientId
    this.attributeInput.processAttributeSchema(this.layerList.getActive().attributeSchema, [], false)
    this.attributeInput.feature = {
      properties:{
        clientId:''
      }
    }
  }

  startMeasurement()
  {
    this.measurementService.isMeasurementOn = true
    this.navCtrl.pop()
  }

  showErrorDialog(text:string)
  {
    let alert = this.alertController.create({
      title: 'Hiba',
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
