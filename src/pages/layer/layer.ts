import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController } from 'ionic-angular';
import { Layer } from '../../classes/layer.class';
import { User } from '../../classes/user.class';

@Component({
  selector: 'page-layer',
  templateUrl: 'layer.html',
})
export class LayerPage {

  constructor(public navCtrl: NavController,
    private alertController:AlertController,
    public navParams: NavParams,
    private user:User,
    private layer: Layer) {

  }

  ionViewDidLoad() {
    if(!this.user.getIsLoggedIn()) this.showErrorDialog('Nincs bejelentkezve!')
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
