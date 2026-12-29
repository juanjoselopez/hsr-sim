# Utilidades para leer los guiones de combate del juego (Config/ConfigAbility) y mostrarlos en pseudocódigo
import json,glob,base64,re,os
ROOT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'tbgd')
def h(s):
    a=b=5381;i=0
    while i<len(s):
        a=((a*33)^ord(s[i]))&0xffffffff
        if i+1<len(s): b=((b*33)^ord(s[i+1]))&0xffffffff
        i+=2
    r=(a+b*1566083941)&0xffffffff
    return r-(1<<32) if r>>31 else r
VIS=set('''WaitAnimState TriggerEffect TriggerAnimState RemoveEffect WaitSecond VCameraConfigChange LookAt RadialBlurEffect SetTeamFormation GlobalMainIntensityEffect
HideLevelStage SetEntityVisible WaitTimelineFinish ShowBattleUI ToggleSpecialSkillMark ModifierAttachEffect ScaleCharacterModel AlignTargetToTeamCenter SyncCharLightAndCameraDir
SetSkillTargetFormationByPos DebugLog TriggerAnimStateWithMove MoveToTargetPosition TargetTimeSlow SetCharacterAnimFollow ShowBattleSkillEnhanced FireProjectile TriggerSound
TriggerSkipDeadHandler HeadLookAt ShowBonusUIEffect SetEntityPosition PlayTimeline LevelAudioState StopTimeline TryStartConnectUltraSkillFrameCapture StackStatusDesc ShowEntityFloatMessage
TriggerSoundInAnim VCameraNoiseChange WaitParallelTimeStamp TriggerUINotify MoveToTargetList AnimSetParameter SetAttachmentScale ClearTargetTimeSlow SetEffectAnimatorParameter MoveStageOnTargetForward
SetBattleUIPanelState SetTargetAssetPreloadState MakeCharacterHUDVisible SetEffectAnimatorTrigger SetModifierOverrideNameForStatus SetTeamRootOffset ShowUIPage ShowActionBarEffect SetAttachmentVisibility
ChangeCharacterUIDisplay TriggerEnergyBarEffect SetCharacterVisibilityFollow SetTargetCustomAssetPreloadState HideFieldEffect ToggleUITop ResetHeadLookAt ToggleSkillPreShow AddBuffPerform
AddGlobalDynamicOffsetIgnoreEntity SetEntityFollowAttachPoint ShowAttackTime SetEffectAnimatorState HideCharacterFilteredEffect WaitFor SetSkillButtonAdditionalStatus SetCharacterPartsVisibility
CharacterReactionAnimConfig SetActionBarItemAnimatorTrigger ClearEntityFollowAttachPoint TriggerAutoLayoutTransferPerform ClearEntityDamageText ShowBattleAvatarPanel CharacterPlayVO ShowBattleScreenEffect
SetCharacterFormation SetCharacterCustomTeamFormation MoveTeam TriggerEffectList ChangeSkillUIDisplay SetEffectProgress RPGColorGradingCurveEffect SetComponentAssetLoadState SetCameraRootFollow
TriggerAdditiveAnimState SetTargetCrossHairVisible PlayCrossHairPreviewFadeIn RefreshQingQueEnergyBarState SetEntityForbidCameraDither GlobalTimeSlow SetHeadButtonEff StopAim ReleaseCharacterHUDVisibleControl
SetNoShadowCaster SetUltraSkillAssetPreload SetDeathDragonSkillButtonState ModifierDetachEffect RemoveGlobalTimeSlow EnableSpecificModifierSpecialMark TeamLookAt StartAim DisableCharacterVO SetBattleBGMState
BattleAudioSwitch SetStanceHintEffect SetHpBreakHint SetSkillTextDialogType OverrideSelectDarkTeamEntityCamera ReleaseEnvProfile SetCharacterVisibleInViewMode SetViewModeEnabled SetDeathDragonLinjian
EnableEmotion GlobalMainIntensityEffectAutoRevert ShowUltraSkillAlternative EnableFieldEffectSoftZOffset CharacterChangeModel CameraFollowEntityTimeScale PauseEntityFollowAttach WaitFrame ResetBattleBGMToStage
SetEntityForceVisible HideModifierEffect LevelAudioSwitch ModifyCharacterOutlineTargetRender SetTargetDamageTextVisible SetDynamicAttachPointEffectAdaptionConfig StackSkillDesc TransitEnvProfile FrameCaptureIfNeed
SetPhainonChargePointPreshow ChangeActionEntityToObserveState RevertActionEntityToObserveState NewFireProjectile AddTargetStancePreshowConfig ShowBattleEventButton SetTargetEntityFadeWithAnim CharacterReplaceAnimatorController
FireMultiProjectiles ShowSkillTextDialog SetModifierEffectVisible StopEffectFollow SetShenJunActionBar SetCharacterScaleFollow OverrideSkillReadyCamera ShowAvatarHUDSpecialEffect CharacterDisableLookAt
SetUseTemporaryLockTarget ResetTeammateAttackPerform FireWaveProjectile FindClosestAttachPoint SkipPopupUIOffset LockAnimatorSpeed CreateAttachPoint ShowBattleQTEUI RefreshWeaknessUI ShowBattleZZZQTEUI
EnableHugeMonsterHalfDither HideEntityForCurrentCamera WriteCustomValueToStatistic SetGlobalShaderProperty HideEntityInActionBarByDelay SetDamageTextStyle SetEffectAutoLayoutScale ClearFormationFaceDeltaRecord
ShowFrameCaptureUI ShowUI ReplaceFrameCaptureUIByCondition SetLayerWeight SetEffectFrameCaptureMatTex SetCustomLocationConfig TriggerUINotifyWithTarget SetSimulationSpeedEnable PlayScreenTransfer BattlePlayVideo
SetCharacterShowSummonUI ShowSkillReadyCamera SetColliderCenterFollowAttachPoint SetTeammateAttackFormation ModifierOverrideOnHitEffect ResetCharacterCustomTeamFormation SetControlSkillMappingClientOnly
SetEnergyBarState SetSummonerEnergyBarState PreloadBattleEventByID LockBattleOperation AbortModifierPhasePerform WaitSkillPerformAbilityFinish AttachPreshowDamageTypeForSkill
MakeSuccess SetSkillTextDialogType CreateTeamFormationSnapshot RestoreTeamFormationSnapshot'''.split())
VISKEYS=set('''HitAnimation HitEffect HitPosHeight HitEffectHeight HitAngleHorizontal HitAngleVertical HitTimeSlowType HitTimeSlowIntensity HitMotion FrameHalt IsFaceToHitDir RandomHitAngleHorizontal HitEffectOffsetAngle
SpecialHitSoundEvent CanTriggerLastKill UIConfig PerformTime StackStatusDesc ScreenSpaceFloatMsg IsHitEffectOffsetByScale HitSource PerformFinishDelay ModifierAffectedPreshowConfig ModifierStancePreshowConfig
ModifierCreateEntityPreshowConfig ApplyBehaviorFlagBindEffects IgnoreHitPerform EffectPath'''.split())
T0='RPG.GameCore.'
def ty(o): return o.get('$type','').replace(T0,'')
NAMES={}
try: NAMES={int(k):v for k,v in json.load(open(os.path.join(os.path.dirname(ROOT),'names.json'))).items()}
except Exception: pass
FN={h(k):k for k in 'min max floor ceil round clamp abs mod pow int'.split()}
def rpn(o):
    b=list(base64.b64decode(o['OpCodes'])); F=16 if b[-1]==17 else 9; NEG=14 if F==16 else 7; i=0; out=[]
    while i<len(b)-1:
        c=b[i]; i+=1
        if c==0: out.append(('c',o['FixedValues'][b[i]].get('Value',0))); i+=1
        elif c==1: out.append(('d',o['DynamicHashes'][b[i]])); i+=1
        elif c==F: out.append(('f',b[i])); i+=1
        elif c==NEG: out.append(('neg',))
        elif c in (2,3,4,5): out.append(('+-*/'[c-2],))
        elif c==6: out.append(('mod',))
        elif c==7: out.append(('==',))
        elif c==11: out.append(('>=',))
        elif c==13: out.append(('?',))
        else: raise Exception(('op',c,b))
    return out
def fnum(x):
    if isinstance(x,dict): x=x.get('Value',x)
    return x
def ex(o,nm=None):
    """expresión dinámica a texto"""
    nm=nm or NAMES
    if o is None: return None
    if not isinstance(o,dict): return str(o)
    if 'PostfixExpr' in o:
        st=[]
        for q in rpn(o['PostfixExpr']):
            k=q[0]
            if k=='c': st.append(f'{q[1]:g}' if isinstance(q[1],(int,float)) else str(q[1]))
            elif k=='d': st.append('$'+str(nm.get(q[1],FN.get(q[1],q[1]))))
            elif k=='f':
                a=[st.pop() for _ in range(q[1])][::-1]; f=st.pop(); st.append(f"{f[1:]}({', '.join(a)})")
            elif k=='neg': st[-1]=f'-({st[-1]})'
            elif k=='?': b_=st.pop(); a=st.pop(); c=st.pop(); st.append(f'({c} ? {a} : {b_})')
            else: b_=st.pop(); a=st.pop(); st.append(f'({a}{k}{b_})')
        return st[-1]
    if 'FixedValue' in o: v=fnum(o['FixedValue']); return f'{v:g}' if isinstance(v,(int,float)) else str(v)
    if o.get('IsDynamic') is False: return '0'
    if set(o)=={'Value'}: return ex(o['Value'],nm) if isinstance(o['Value'],dict) else str(o['Value'])
    return None
LISTS=('SuccessTaskList','FailedTaskList','TaskList','OnStart','CallbackConfig')
def pt(o,nm=None):
    """predicado / objetivo / valor a texto corto"""
    if o is None: return ''
    if isinstance(o,list): return '['+', '.join(pt(x,nm) for x in o)+']'
    if not isinstance(o,dict): return str(o)
    e=ex(o,nm) if ('PostfixExpr' in o or 'FixedValue' in o or 'IsDynamic' in o or set(o)=={'Value'}) else None
    if e is not None: return e
    t=ty(o)
    if t=='TargetAlias': return '@'+str(o.get('Alias'))
    if t=='ByAnd': return '('+' && '.join(pt(x,nm) for x in o.get('PredicateList',[]))+')'
    if t=='ByAny': return '('+' || '.join(pt(x,nm) for x in o.get('PredicateList',[]))+')'
    if t=='ByNot': return '!'+pt(o.get('Predicate'),nm)
    if t=='TargetSequence': return 'seq['+' > '.join(pt(x,nm) for x in o.get('Sequence',[]))+']'
    inner=', '.join(f'{k}={pt(v,nm)}' for k,v in o.items() if k not in('$type',) and k not in VISKEYS)
    return f'{t}({inner})' if t else '{'+inner+'}'
def tasks(L,ind=0,nm=None,out=None):
    out=[] if out is None else out; p='  '*ind
    for o in L or []:
        t=ty(o)
        if t in VIS: continue
        if t=='PredicateTaskList':
            s=[]; tasks(o.get('SuccessTaskList'),ind+1,nm,s); f=[]; tasks(o.get('FailedTaskList'),ind+1,nm,f)
            if s or f:
                out.append(p+'if '+pt(o.get('Predicate'),nm)+':'); out+=s or [p+'  pass']
                if f: out.append(p+'else:'); out+=f
            continue
        subs={k:v for k,v in o.items() if isinstance(v,list) and v and isinstance(v[0],dict) and '$type' in v[0] and not ty(v[0]).startswith(('By','Target'))}
        args=', '.join(f'{k}={pt(v,nm)}' for k,v in o.items() if k!='$type' and k not in subs and k not in VISKEYS)
        out.append(f'{p}{t}({args})')
        for k,v in subs.items():
            s=[]; tasks(v,ind+2,nm,s)
            if s: out.append(f'{p}  .{k}:'); out+=s
    return out
def modifier(n,m,nm=None,ind=0):
    out=['  '*ind+f'MOD {n}: '+', '.join(f'{k}={pt(v,nm)}' for k,v in m.items() if k not in('_CallbackList','DynamicValues','OnAbilityPropertyChange','OnDynamicValueChange','OnElationPointChange') and k not in VISKEYS)]
    if m.get('DynamicValues'):
        out[0]+=' DYN{'+', '.join(f"{(nm or NAMES).get(int(k),k)}"+(':'+pt(v,nm) if v.get('ReadInfo',{}).get('Type','None')!='None' else '') for k,v in m['DynamicValues'].get('Floats',{}).items())+'}'
    for c in m.get('_CallbackList',[]):
        s=[]; tasks(c.get('CallbackConfig'),ind+2,nm,s)
        if s: out.append('  '*(ind+1)+f"on {c['Event']}"+(f" [prio {c['Priority']}]" if 'Priority' in c else '')+':'); out+=s
    for k in ('OnAbilityPropertyChange','OnDynamicValueChange','OnElationPointChange'):
        for c in m.get(k,[]) if isinstance(m.get(k),list) else []:
            out.append('  '*(ind+1)+k+' '+json.dumps(c).replace(T0,'')[:300] if '_x' in c else '  '*(ind+1)+k+' '+', '.join(f'{a}={pt(b,nm)}' for a,b in c.items() if not(isinstance(b,list) and b and isinstance(b[0],dict) and '$type' in b[0])))
            for a,b in c.items():
                if isinstance(b,list) and b and isinstance(b[0],dict) and '$type' in b[0]: out.append('  '*(ind+2)+a+':'); tasks(b,ind+3,nm,out)
    return out
def ability(a,nm=None):
    out=[f"ABILITY {a['Name']} target={pt(a.get('TargetInfo'),nm)} "+', '.join(f'{k}={pt(v,nm)}' for k,v in a.items() if k not in('Name','TargetInfo','OnStart','Modifiers','DynamicValues','OnAdd','OnAbort','OnRemove') )[:300]]
    for k in ('OnAdd','OnStart','OnAbort','OnRemove'):
        s=tasks(a.get(k),2,nm)
        if s: out.append(f'  {k}:'); out+=s
    for n,m in (a.get('Modifiers') or {}).items(): out+=modifier(n,m,nm,1)
    return out
def show(path):
    d=json.load(open(os.path.join(ROOT,path))); o=[]
    for a in d.get('AbilityList',[]):
        if '_Camera' in a['Name']: continue
        o+=ability(a)
    for n,m in (d.get('GlobalModifiers') or {}).items(): o+=modifier(n,m)
    return o
if __name__=='__main__':
    import sys
    print('\n'.join(show(sys.argv[1])))
