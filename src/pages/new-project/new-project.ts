import { Component } from '@angular/core';
import { IonicPage, NavController, NavParams, AlertController } from 'ionic-angular';
import { ProjectList } from '../../classes/project-list.class'
import { Project } from '../../classes/project.class'
import { ProjectLocalService } from '../../services/project/project-local.service'
import { ProjectService } from '../../services/project/project.service'
import { ProjectPage } from '../project/project'
import { MapWrapperService } from '../../services/map/map-wrapper.service'
import { MapInputService } from '../../services/map/map-input.service'
import { User } from '../../classes/user.class';

@Component({
  selector: 'page-new-project',
  templateUrl: 'new-project.html',
})
export class NewProjectPage {
  private name:string = ''

  constructor(public navCtrl: NavController,
    private alertController:AlertController,
    private projectList:ProjectList,
    private projectLocalService:ProjectLocalService,
    private projectService:ProjectService,
    private project:Project,
    private mapWrapperService:MapWrapperService,
    private mapInputService:MapInputService,
    private user: User,
    public navParams: NavParams) {

  }

  ionViewDidLoad() {

  }

  async createClick(event:any)
  {
    if(this.user.getIsLoggedIn()) {
      let saveRes = await this.projectLocalService.saveUnexisting(this.name)
      if(saveRes.success) await this.projectService.open(saveRes.data.project.uuid, saveRes.data.project.clientId)
      this.projectService.prepareProjectList()

      await this.mapWrapperService.init()
      await this.mapInputService.init()

      this.navCtrl.setRoot(ProjectPage)
    } else {
      this.showErrorDialog('Nincs bejelentkezve!')
    }
  }

  cancelClick(event:any)
  {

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
