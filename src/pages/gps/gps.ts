import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, LoadingController } from 'ionic-angular';
import { PositionService } from '../../services/position.service';
import { OrientationService } from '../../services/orientation.service';

@Component({
  selector: 'page-gps',
  templateUrl: 'gps.html',
})
export class GpsPage {


  constructor(public navCtrl: NavController,
    public navParams: NavParams,
    private loadingController:LoadingController,
    private orientationService:OrientationService,
    private positionService:PositionService) {
  }

  ionViewDidLoad() {

  }

  async startGpsClick(event:any){
    let startRes = await this.positionService.startGps()
    if(startRes.success == true){
      await this.positionService.getGps()
      await this.orientationService.startCompass()
    }
  }

  async stopGpsClick(event:any){
    await this.positionService.stopGps()
    await this.orientationService.stopCompass()
  }

}
