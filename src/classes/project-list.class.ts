import { Injectable } from '@angular/core';
import { AsyncResponse } from '../models/async-response.model'
import { ProjectListItem } from '../models/project-list-item.model'

@Injectable()
export class ProjectList {

  public projectList : Array<ProjectListItem> = []

  constructor()
  {

  }


  /*
  * Projekt adatainak lekérdezése a listából, clientid alapján.
  */
  getProjectFromList(clientId:string)
  {
    let filteredProjectList = this.projectList.filter((project:any) => project.clientId == clientId)
    if(filteredProjectList.length == 1) return {success:true, data:{project:filteredProjectList[0]}, message:''}
    return {success:false, data:{}, message:'projectNotFound'}
  }

  //Getters&setters
  getProjectList() {  return this.projectList  }
}
