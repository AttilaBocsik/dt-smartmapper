import { Injectable } from '@angular/core';
import { AsyncResponse } from '../../models/async-response.model';
import { File } from '@ionic-native/file';


@Injectable()
export class ImageLocalService {

    constructor(public file: File) { }

    /**
     * Új kép tárolása fájlban
     * @param projectUuid
     * @param layerUuid
     * @param featureUuid
     * @param fileName
     * @param clientId
     * @param base64Image
     */
    public async addPhoto(projectUuid: string, layerUuid: string, featureUuid: string, fileName: string, clientId: string, base64Image: any): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                let photoObj = {
                    projectUuid: projectUuid,
                    layerUuid: layerUuid,
                    featureUuid: featureUuid,
                    fileName: fileName,
                    clientId: clientId,
                    src: base64Image
                }
                //Létezik-e projectUuid mappa,ha nem létrehozzuk.
                let resDir1 = await this.checkDirectory(this.file.dataDirectory, projectUuid)
                if (!resDir1) await this.createDirectory(this.file.dataDirectory, projectUuid)
                //JSON fájl létrehozása ás objektum beleírása
                let filePath = this.file.dataDirectory + projectUuid + "/"
                let fileAllName = layerUuid + "_" + featureUuid + "_" + fileName
                await this.writeJSON(filePath, fileAllName, photoObj)
                return resolve({ success: true, data: {}, message: '' })
            } catch (ex) {
                console.error('PhotoLocalService/addPhoto error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Feature-hez tartozó képek listázása
     * @param projectUuid
     * @param layerUuid
     * @param featureUuid
     */
    public async getPhotoList(projectUuid: string, layerUuid: string, featureUuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                let filePath = this.file.dataDirectory
                console.log('FilePath: ', filePath)
                this.file.listDir(filePath, projectUuid).then(res => {
                    return resolve({ success: true, data: { photoList: res }, message: '' })
                }, (error: any) => {
                    console.log('List directory/file error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('PhotoLocalService/getPhotoList error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Photot törlése fájl-rendszerből layer szerint
     * @param projectUuid
     * @param layerUuid
     */
    public async deleteImageFromLocalByLayer(projectUuid: string, layerUuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                let filePath = this.file.dataDirectory
                this.file.listDir(filePath, projectUuid).then(photoList => {
                    photoList.forEach(async photoElement => {
                        let photoArray = photoElement.fullPath.split('/')
                        let fileArray = photoArray[2].split('_')
                        if (layerUuid == fileArray[0]) {
                            let checkRes = this.checkFiles(photoArray[1], fileArray[0], fileArray[1], fileArray[2])
                            if (checkRes) await this.removePhoto(photoArray[1], fileArray[0], fileArray[1], fileArray[2])
                        }
                    })
                    return resolve({ success: true, data: {}, message: '' })
                }, (error: any) => {
                    console.log('List layer directory/file error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('PhotoLocalService/deleteImageFromLocalByLayer error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Layer-hez tartozó képek listázása
     * @param projectUuid
     * @param layerUuid
     */
    public async getPhotoListLayer(projectUuid: string, layerUuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                let filePath = this.file.dataDirectory
                this.file.listDir(filePath, projectUuid).then(res => {
                    return resolve({ success: true, data: { photoList: res }, message: '' })
                }, (error: any) => {
                    console.log('List layer directory/file error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('PhotoLocalService/getPhotoListLayer error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Kép törlése
     * @param projectUuid
     * @param layerUuid
     * @param featureUuid
     * @param photoUuid
     */
    public async removePhoto(projectUuid: string, layerUuid: string, featureUuid: string, photoUuid: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                let filePath = this.file.dataDirectory + projectUuid
                this.file.removeFile(filePath, layerUuid + "_" + featureUuid + "_" + photoUuid).then(res => {
                    return resolve({ success: true, data: {}, message: res })
                }, (error: any) => {
                    console.log('Remove file error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('PhotoLocalService/removePhoto error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Mappa törlése
     * @param path
     * @param dirName
     */
    public async removeDirectory(path: string, dirName: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
                this.file.removeRecursively(path, dirName).then(res => {
                    return resolve({ success: true, data: {}, message: res })
                }, (error: any) => {
                    console.log('Remove directory error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('PhotoLocalService/removeDirectory error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }

    /**
     * Mappa létezik-e?
     * @param path
     * @param dir
     */
    async checkDirectory(path: string, dir: string): Promise<boolean> {
        return new Promise<boolean>(async (resolve: Function) => {
            this.file.checkDir(path, dir).then((fileRes) => {
                console.log('Directory exists: ' + dir)
                return resolve(fileRes)
            }, (error: any) => {
                console.log('Check directory error:', JSON.stringify(error))
                return resolve(false)
            })
        })
    }

    /**
     * Mappa létrehozása
     * @param path
     * @param dirName
     */
    async createDirectory(path: string, dirName: string): Promise<any> {
        return new Promise<any>(async (resolve: Function) => {
            this.file.createDir(path, dirName, true).then((fileRes) => {
                console.log('Create directory: ' + dirName)
                return resolve(fileRes)
            }, (error: any) => {
                console.log('Create directory error:', error)
                return resolve(false)
            })
        })
    }

    /**
     * Fájl létezik-e
     * @param projectUuid
     * @param layerUuid
     * @param featureUuid
     * @param photoUuid
     */
    async checkFiles(projectUuid: string, layerUuid: string, featureUuid: string, photoUuid: string): Promise<boolean> {
        return new Promise<boolean>(async (resolve: Function) => {
            try {
                this.file.listDir(this.file.dataDirectory, projectUuid).then(async res => {
                    let _file = layerUuid + '_' + featureUuid + '_' + photoUuid
                    for (let i = 0; i < res.length; i++) {
                        const urlLength = res[i].nativeURL.length - res[i].name.length
                        const path = res[i].nativeURL
                        let photoNewPath = path.slice(0, urlLength)
                        let photoRes = await this.readFileAsText(photoNewPath, res[i].name)
                        if (photoRes.success) {
                            let _clientId = photoRes.data.object.layerUuid + '_' + photoRes.data.object.featureUuid + '_' + photoRes.data.object.clientId
                            if (_clientId == _file) return resolve(true)
                        }
                    }
                    return resolve(false)
                }, (error: any) => {
                    console.log('checkFiles/file error:', error)
                    return resolve(false)
                })
            } catch (ex) {
                console.error('PhotoLocalService/checkFiles error. Ex:', ex)
                return resolve(false)
            }
        })
    }

    /**
     * Image létezik-e
     * @param projectUuid
     * @param layerUuid
     * @param featureUuid
     * @param photoUuid
     */
    async isExistImage(projectUuid: string, layerUuid: string, featureUuid: string, photoUuid: string): Promise<boolean> {
        return new Promise<boolean>(async (resolve: Function) => {
            try {
                this.file.listDir(this.file.dataDirectory, projectUuid).then(async res => {
                    let _file = layerUuid + '_' + featureUuid + '_' + photoUuid
                    for (let i = 0; i < res.length; i++) {
                        const urlLength = res[i].nativeURL.length - res[i].name.length
                        const path = res[i].nativeURL
                        let photoNewPath = path.slice(0, urlLength)
                        let photoRes = await this.readFileAsText(photoNewPath, res[i].name)
                        if (photoRes.success) {
                            let _clientId = photoRes.data.object.layerUuid + '_' + photoRes.data.object.featureUuid + '_' + photoRes.data.object.clientId
                            if (_clientId == _file) return resolve(true)
                        }
                    }
                    return resolve(false)
                }, (error: any) => {
                    console.log('isExistImage/file error:', error)
                    return resolve(false)
                })
            } catch (ex) {
                console.error('PhotoLocalService/isExistImage error. Ex:', ex)
                return resolve(false)
            }
        })
    }

    /**
     * Fájl létrehozása és beleírás
     * @param filePath
     * @param filename
     * @param object
     */
    async writeJSON(filePath, filename, object): Promise<any> {
        return new Promise<any>(async (resolve: Function) => {
            this.file.writeFile(filePath, filename, JSON.stringify(object), { replace: true }).then((fileRes) => {
                console.log('Create new JSON file: ' + filename)
                return resolve(fileRes)
            }, (error: any) => {
                console.log('Create file error:', error)
                return resolve(false)
            })
        })
    }

    /**
     * Fájl visszaadása objektumként
     * @param path
     * @param file
     */
    async readFileAsText(path: string, file: string): Promise<AsyncResponse> {
        return new Promise<AsyncResponse>(async (resolve: Function) => {
            try {
              console.log('Readastext...')
                this.file.readAsText(path, file).then((fileString) => {
                  //  console.log('Read JSON file: ' + fileString)
                    return resolve({ success: true, data: { object: JSON.parse(fileString) }, message: '' })
                }, (error: any) => {
                    console.log('Read file error:', error)
                    return resolve({ success: false, data: {}, message: error })
                })
            } catch (ex) {
                console.error('ImageLocalService/readFileAsText error. Ex:', ex)
                return resolve({ success: false, data: {}, message: 'applicationError' })
            }
        })
    }
}
