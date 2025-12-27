import axios from 'axios'

interface FeishuLoginParams {
  app_id: string
  redirect_uri: string
  response_type: string
  scope: string
  state: string
}

interface FeishuTokenResponse {
  code: number
  msg: string
  data: {
    access_token: string
    refresh_token: string
    id_token: string
    expires_in: number
    refresh_expires_in: number
    token_type: string
    scope: string
    user_id: string
  }
}

interface FeishuUserInfoResponse {
  code: number
  msg: string
  data: {
    user: {
      name: string
      en_name: string
      avatar_url: string
      avatar_thumb: string
      avatar_middle: string
      avatar_big: string
      open_id: string
      union_id: string
      user_id: string
      email: string
      mobile: string
      gender: string
      status: number
    }
  }
}

export class FeishuService {
  private readonly appId: string
  private readonly appSecret: string
  private readonly baseUrl: string

  constructor() {
    this.appId = import.meta.env.VITE_FEISHU_APP_ID || ''
    this.appSecret = import.meta.env.VITE_FEISHU_APP_SECRET || ''
    this.baseUrl = 'https://open.feishu.cn/open-apis'
  }

  getLoginUrl(redirectUri: string, state: string = 'STATE'): string {
    const params: FeishuLoginParams = {
      app_id: this.appId,
      redirect_uri: encodeURIComponent(redirectUri),
      response_type: 'code',
      scope: 'user_info',
      state: state
    }

    const queryString = new URLSearchParams(params as any).toString()
    return `https://open.feishu.cn/open-apis/authen/v1/index?${queryString}`
  }

  async getAccessToken(code: string): Promise<FeishuTokenResponse> {
    const url = `${this.baseUrl}/authen/v1/access_token`
    const response = await axios.post(url, {
      grant_type: 'authorization_code',
      code: code,
      app_id: this.appId,
      app_secret: this.appSecret
    })
    return response.data
  }

  async getUserInfo(accessToken: string): Promise<FeishuUserInfoResponse> {
    const url = `${this.baseUrl}/authen/v1/user_info`
    const response = await axios.get(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    })
    return response.data
  }

  async refreshAccessToken(refreshToken: string): Promise<FeishuTokenResponse> {
    const url = `${this.baseUrl}/authen/v1/refresh_access_token`
    const response = await axios.post(url, {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      app_id: this.appId,
      app_secret: this.appSecret
    })
    return response.data
  }
}

export const feishuService = new FeishuService()
