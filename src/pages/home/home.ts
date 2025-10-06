import { Component } from '@angular/core';
import { NavController, MenuController } from 'ionic-angular';
import { Test } from '../../test'
import { User } from '../../classes/user.class';
import { AppManagerService } from '../../services/app-manager.service';
import { LoginPage } from '../login/login';

@Component({
  selector: 'page-home',
  templateUrl: 'home.html'
})

export class HomePage {

  public nmea : Array<string>= ['']

  constructor(public navCtrl: NavController,
    private appManagerService:AppManagerService,
    public menuCtrl: MenuController,
    private test:Test,
    private user:User) {

  }

  ionViewDidLoad()
  {
    this.menuCtrl.enable(true, 'sideMenu')
  }

  runTests(event:any)
  {
    this.test.runTests()
  }

  logoutClick(event:any)
  {
    this.appManagerService.logout()
    this.navCtrl.setRoot(LoginPage)
  }

}
