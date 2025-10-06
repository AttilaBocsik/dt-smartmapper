import { Component, ViewChild } from '@angular/core';
import { Nav, Platform, App } from 'ionic-angular';
import { StatusBar } from '@ionic-native/status-bar';
import { SplashScreen } from '@ionic-native/splash-screen';

import { AttributeListPage }  from '../pages/attribute-list/attribute-list';
import { AttributeInputPage } from '../pages/attribute-input/attribute-input';
import { HomePage }           from '../pages/home/home';
import { GpsPage }            from '../pages/gps/gps';
import { LayerPage }          from '../pages/layer/layer';
import { LoginPage }          from '../pages/login/login';
import { MapPage }            from '../pages/map/map';
import { NewLayerPage }       from '../pages/new-layer/new-layer';
import { NewProjectPage }     from '../pages/new-project/new-project';
import { ProjectPage }        from '../pages/project/project';
import { ProjectListPage }    from '../pages/project-list/project-list';
import { RegisterPage }       from '../pages/register/register';

import { AppManagerService }  from '../services/app-manager.service';
import { MapWrapperService }  from '../services/map/map-wrapper.service';

@Component({
  templateUrl: 'app.html'
})
export class MyApp {
  @ViewChild(Nav) nav: Nav;
  rootPage:any = LoginPage;

  pages: Array<{title: string, component: any}>

  constructor(platform: Platform,
    appManagerService:AppManagerService,
    private mapWrapperService: MapWrapperService,
    statusBar: StatusBar,
    app: App,
    splashScreen: SplashScreen) {
    platform.ready().then(() => {
      appManagerService.init()
      statusBar.styleDefault()
      splashScreen.hide()

      this.pages = [
        { title: 'Home', component: HomePage },
        { title: 'Gps', component: GpsPage },
        { title: 'Attribútumlista', component: AttributeListPage},
        { title: 'Térkép', component: MapPage},
        { title: 'Új réteg', component: NewLayerPage},
        { title: 'Új projekt', component: NewProjectPage},
        { title: 'Projekt', component: ProjectPage},
        { title: 'Projekt lista', component: ProjectListPage}
      ]
    })
  }

  openPage(page) {
    console.log('component: ', this.nav.getActive().name, page.component.name)
    if(this.nav.getActive().name != page.component.name ) this.nav.setRoot(page.component)
  }
}
