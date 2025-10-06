import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController, LoadingController, MenuController } from 'ionic-angular';
import { User } from '../../classes/user.class'
import { Storage } from '@ionic/storage';
import { HomePage } from '../home/home';
import { AppManagerService }  from '../../services/app-manager.service';


@Component({
  selector: 'page-login',
  templateUrl: 'login.html',
})
export class LoginPage {
  private email: string = ''
  private password: string = ''

  constructor(private navCtrl: NavController,
    public loadingCtrl: LoadingController,
    public alertCtrl: AlertController,
    public menuCtrl: MenuController,
    private user:User,
    private appManagerService:AppManagerService,
    private storage: Storage,
    private navParams: NavParams) {
      this.init()
  }

  ionViewDidLoad() {
    this.menuCtrl.enable(false, 'sideMenu')
  }

  async init()
  {
    let subsc = this.user.isLoggedIn.subscribe((isLoggedIn:boolean) => {
      if(isLoggedIn) {
        this.navCtrl.setRoot(HomePage)
        subsc.unsubscribe()
      }
    })
  }

  async loginClick(event)
  {
    let loading = this.loadingCtrl.create({ content: 'Bejelentkezés...' })
    loading.present()

    let actionRes = await this.user.login(this.email, this.password)
    console.log('actionRes:', actionRes)
    if(actionRes.success)
    {
      this.appManagerService.init()
      loading.dismiss()
      this.navCtrl.setRoot(HomePage)
      this.menuCtrl.enable(true, 'sideMenu')
    } else {
      console.log('err:',actionRes.message)
      loading.dismiss()
      if(actionRes.message == 'credentialError')
      {
        console.error('Hibás felhasználónév vagy jelszó!')
        this.presentAlert('Hibás felhasználónév vagy jelszó!')
      } else if(actionRes.message == 'notActiveAccount')
      {
        this.presentAlert('Nem aktivált felhasználó!')
      } else {
        this.presentAlert('Ismeretlen hiba!')
        console.error('Ismeretlen hiba bejelentkezéskor!')
      }
    }
  }

  presentAlert(txt: string) {
    let alert = this.alertCtrl.create({
      title: txt,
      subTitle: '',
      buttons: ['OK']
    });
    alert.present()
  }
}
